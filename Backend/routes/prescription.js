const express = require('express');
const router = express.Router();
const multer = require('multer');
// ─── Multer: memory storage ───────────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'), false);
  }
});

// ─── POST /api/prescription/analyze ──────────────────────────────────────────
router.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    // 1. Validate file
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded. Please select an image file.' });
    }

    console.log(`\n${'─'.repeat(50)}`);
    console.log(`📷 Image: ${req.file.originalname} (${(req.file.size / 1024).toFixed(1)} KB, ${req.file.mimetype})`);

    // 2. OCR with OCR.Space API
    console.log('🔍 Starting OCR...');
    let rawText = '';
    let cleanedText = '';
    
    try {
      const { extractTextFromImage } = require('../services/ocrService');
      cleanedText = await extractTextFromImage(req.file.buffer);
      rawText = cleanedText; // ocrService already returns cleaned/structured text
      console.log(`✅ OCR complete — ${cleanedText.length} characters extracted`);
    } catch (ocrErr) {
      console.error('❌ OCR Error:', ocrErr.message);
      return res.status(422).json({ error: `OCR failed: ${ocrErr.message}` });
    }

    // 3. Handle empty OCR
    if (!cleanedText || cleanedText.replace(/\s/g, '').length < 5) {
      return res.status(422).json({
        error: 'The image produced no readable text. Try a clearer, well-lit photo of the prescription.',
        rawText: cleanedText
      });
    }

    // 5. Check API key
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.warn('⚠️ OPENROUTER_API_KEY missing — returning OCR-only fallback');
      return res.status(200).json({
        rawText,
        isFallback: true,
        simplifiedExplanation: 'OpenRouter API key is not set. Add OPENROUTER_API_KEY to backend/.env to enable AI simplification.',
        medicines: []
      });
    }

    // 6. Call the AI Service
    const language = req.body.language || 'English';
    console.log(`🤖 Calling AI Service (language: ${language})...`);
    
    // Import the service dynamically or at the top of the file
    const { simplifyPrescription } = require('../services/geminiService');
    const parsedData = await simplifyPrescription(cleanedText, language);

    // 7. Drug Interaction Check (only if 2+ medicines found)
    let drugInteractions = [];
    const medicines = parsedData.medicines || [];

    if (medicines.length >= 2) {
      console.log(`💊 Checking drug interactions for ${medicines.length} medicines...`);
      try {
        const { checkDrugInteractions } = require('../services/interactionService');
        const medicineNames = medicines
          .map(m => m.name)
          .filter(name => name && typeof name === 'string' && name.trim().length > 0);

        if (medicineNames.length >= 2) {
          const interactionResult = await checkDrugInteractions(medicineNames, language);
          drugInteractions = interactionResult.warnings || [];
          console.log(`💊 Found ${drugInteractions.length} interaction warning(s)`);
        }
      } catch (interactionErr) {
        // Interaction check failure should NEVER block the main response
        console.warn('⚠️ Interaction check failed (non-blocking):', interactionErr.message);
      }
    }

    // 8. Return success
    console.log('🎉 Analysis complete — sending response to frontend');
    console.log(`${'─'.repeat(50)}\n`);

    return res.status(200).json({
      rawText,
      simplifiedExplanation: parsedData.simplifiedExplanation || '',
      medicines: parsedData.medicines || [],
      drugInteractions,
      modelUsed: "google/gemini-2.5-flash",
      isFallback: parsedData.isFallback || false
    });

  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    res.status(500).json({ error: `Server error: ${err.message}` });
  }
});

module.exports = router;
