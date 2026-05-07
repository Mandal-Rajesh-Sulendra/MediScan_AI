const express = require('express');
const router = express.Router();
const multer = require('multer');
const Tesseract = require('tesseract.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ─── Multer: memory storage ───────────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'), false);
  }
});

// ─── Gemini model priority list ───────────────────────────────────────────────
// These are confirmed available for this API key via ListModels
const GEMINI_MODELS = [
  'gemini-flash-latest',     // ✅ CONFIRMED WORKING - primary
  'gemini-2.5-flash',        // fallback 1
  'gemini-pro-latest',       // fallback 2
  'gemini-2.0-flash',        // fallback 3
];

// ─── OCR Text Cleaner ─────────────────────────────────────────────────────────
function cleanOCRText(rawText) {
  return rawText
    .replace(/[^\x20-\x7E\n\r]/g, ' ')  // Remove non-printable chars
    .replace(/\s{3,}/g, '  ')            // Collapse excessive spaces
    .replace(/\n{3,}/g, '\n\n')          // Collapse excessive newlines
    .replace(/[|\\[\]{}<>@#$%^*~`]/g, ' ') // Remove noisy symbols
    .trim();
}

// ─── Gemini with model fallback ───────────────────────────────────────────────
async function callGeminiWithFallback(apiKey, prompt) {
  const genAI = new GoogleGenerativeAI(apiKey);
  const errors = [];

  for (const modelName of GEMINI_MODELS) {
    try {
      console.log(`   🤖 Trying Gemini model: ${modelName}...`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      console.log(`   ✅ Model ${modelName} succeeded!`);
      return { text, modelUsed: modelName };
    } catch (err) {
      const errMsg = err.message || String(err);
      console.warn(`   ⚠️ Model ${modelName} failed: ${errMsg.substring(0, 100)}`);
      errors.push(`${modelName}: ${errMsg.substring(0, 80)}`);

      // If it's an auth error, no point trying other models
      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key')) {
        throw new Error('Invalid Gemini API key. Please check your GEMINI_API_KEY in backend/.env');
      }
    }
  }

  throw new Error(`All Gemini models failed.\n${errors.join('\n')}`);
}

// ─── Parse Gemini JSON response safely ───────────────────────────────────────
function parseGeminiJSON(text) {
  // Strip markdown code fences
  let clean = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim();

  // Extract JSON object
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    clean = clean.slice(start, end + 1);
  }

  return JSON.parse(clean);
}

// ─── POST /api/prescription/analyze ──────────────────────────────────────────
router.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    // 1. Validate file
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded. Please select an image file.' });
    }

    console.log(`\n${'─'.repeat(50)}`);
    console.log(`📷 Image: ${req.file.originalname} (${(req.file.size / 1024).toFixed(1)} KB, ${req.file.mimetype})`);

    // 2. OCR with Tesseract
    console.log('🔍 Starting OCR...');
    let rawText = '';
    try {
      const { data: { text } } = await Tesseract.recognize(
        req.file.buffer,
        'eng',
        {
          logger: m => {
            if (m.status === 'recognizing text') {
              process.stdout.write(`\r   OCR: ${Math.round(m.progress * 100)}%`);
            }
          }
        }
      );
      rawText = text.trim();
      process.stdout.write('\n');
      console.log(`✅ OCR complete — ${rawText.length} characters extracted`);
      console.log('📄 Raw OCR preview:', rawText.substring(0, 200) + (rawText.length > 200 ? '...' : ''));
    } catch (ocrErr) {
      console.error('❌ OCR Error:', ocrErr.message);
      return res.status(422).json({ error: `OCR failed: ${ocrErr.message}` });
    }

    // 3. Handle empty OCR
    if (!rawText || rawText.replace(/\s/g, '').length < 5) {
      return res.status(422).json({
        error: 'The image produced no readable text. Try a clearer, well-lit photo of the prescription.',
        rawText: rawText
      });
    }

    // 4. Clean OCR text
    const cleanedText = cleanOCRText(rawText);
    console.log(`🧹 Cleaned OCR text (${cleanedText.length} chars)`);

    // 5. Check API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ GEMINI_API_KEY missing — returning OCR-only fallback');
      return res.status(200).json({
        rawText,
        isFallback: true,
        simplifiedExplanation: 'Gemini API key is not set. Add GEMINI_API_KEY to backend/.env to enable AI simplification.',
        medicines: []
      });
    }

    // 6. Build Gemini prompt
    const language = req.body.language || 'English';
    const prompt = `You are an expert medical assistant helping patients understand their prescriptions.

The following text was extracted via OCR from a handwritten or printed medical prescription. The text may have OCR errors, unusual spacing, or abbreviations. Parse it intelligently.

OCR Extracted Prescription Text:
"""
${cleanedText}
"""

Your job:
- Identify ALL medicines/drugs mentioned (including abbreviated names).
- Explain each in simple, patient-friendly language.
- Detect potential drug interactions or safety warnings.
- Translate ALL output values into ${language}.
- Handle poor OCR quality gracefully — make best-effort interpretations.

Return ONLY a valid JSON object with NO markdown, NO code blocks, NO extra text — just the raw JSON:
{
  "simplifiedExplanation": "A clear 2-3 sentence summary of the overall prescription in ${language}",
  "medicines": [
    {
      "name": "Medicine name (and generic name if known)",
      "purpose": "What this medicine treats/does",
      "dosage": "Amount per dose (e.g., 500mg, 1 tablet)",
      "timing": "When to take (e.g., twice daily after meals)",
      "duration": "How long to take it (e.g., 7 days, or 'as directed')",
      "sideEffects": "Common side effects to watch for",
      "precautions": "Important safety warnings or dietary restrictions",
      "interactionWarning": "Known drug interactions, or 'None known'"
    }
  ]
}

If you truly cannot identify any medicines from the OCR text, return:
{
  "simplifiedExplanation": "Could not clearly identify medicines from this prescription image. Please consult your doctor or pharmacist.",
  "medicines": []
}`;

    // 7. Call Gemini with fallback
    console.log(`🤖 Calling Gemini API (language: ${language})...`);
    let geminiResult;
    try {
      geminiResult = await callGeminiWithFallback(apiKey, prompt);
      console.log(`✅ Gemini success via model: ${geminiResult.modelUsed}`);
      console.log('📊 Gemini response length:', geminiResult.text.length, 'chars');
    } catch (geminiErr) {
      console.error('❌ All Gemini models failed:', geminiErr.message);
      // Graceful fallback — still show OCR text
      return res.status(200).json({
        rawText,
        isFallback: true,
        simplifiedExplanation: `AI simplification failed: ${geminiErr.message}`,
        medicines: []
      });
    }

    // 8. Parse Gemini JSON
    let parsedData;
    try {
      parsedData = parseGeminiJSON(geminiResult.text);
      console.log(`✅ JSON parsed — ${parsedData.medicines?.length || 0} medicine(s) found`);
    } catch (parseErr) {
      console.error('❌ JSON parse failed:', parseErr.message);
      console.error('Raw Gemini response:', geminiResult.text.substring(0, 500));
      return res.status(200).json({
        rawText,
        isFallback: true,
        simplifiedExplanation: `AI responded but the output could not be parsed. Raw response: ${geminiResult.text.substring(0, 400)}`,
        medicines: []
      });
    }

    // 9. Return success
    console.log('🎉 Analysis complete — sending response to frontend');
    console.log(`${'─'.repeat(50)}\n`);

    return res.status(200).json({
      rawText,
      simplifiedExplanation: parsedData.simplifiedExplanation || '',
      medicines: parsedData.medicines || [],
      modelUsed: geminiResult.modelUsed,
      isFallback: false
    });

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    res.status(500).json({ error: `Server error: ${err.message}` });
  }
});

module.exports = router;
