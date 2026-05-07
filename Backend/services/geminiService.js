const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,

  baseURL: "https://openrouter.ai/api/v1",
});

// ================================
// OCR CLEANING
// ================================

function cleanOCRText(text) {
  return text
    .replace(/\r/g, " ")
    .replace(/\n+/g, "\n")
    .replace(/[^\w\s\-\/.,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ================================
// AI FUNCTION
// ================================

const simplifyPrescription = async (rawText, language = "English") => {
  try {
    // Clean OCR text
    const cleanedText = cleanOCRText(rawText);

    // Prevent useless AI requests
    if (cleanedText.length < 5) {
      return {
        simplifiedExplanation: "Prescription image is unclear. Please try again with a better photo.",
        medicines: [],
        isFallback: true,
      };
    }

    // Small optimized prompt
    const prompt = `
You are an expert AI medical prescription assistant.
The following text was extracted via OCR from a handwritten or printed medical prescription. It may contain spelling mistakes, unclear handwriting, or random characters.

Your task:
1. Identify all likely medicine names. If the exact medicine is unclear, provide the closest likely interpretation.
2. Determine the purpose, dosage, timing, duration, and precautions for each medicine.
3. Translate ALL output into ${language}.
4. Handle poor OCR quality gracefully — make best-effort interpretations.

Return ONLY a valid JSON object. Do not include markdown formatting, explanations, or code blocks. Just the raw JSON.

Prescription OCR Text:
"""
${cleanedText}
"""

Required JSON Format:
{
  "simplifiedExplanation": "A clear 2-3 sentence summary of the overall prescription in ${language}",
  "medicines": [
    {
      "name": "Medicine name (and generic name if known)",
      "purpose": "What this medicine treats/does",
      "dosage": "Amount per dose (e.g., 500mg, 1 tablet)",
      "timing": "When to take (e.g., twice daily after meals)",
      "duration": "How long to take it (e.g., 7 days, or 'as directed')",
      "precautions": "Important safety warnings or dietary restrictions"
    }
  ]
}
`;

    console.log("Sending request to OpenRouter...");

    // API call with timeout
    const completion = await Promise.race([
      client.chat.completions.create({
        model: "google/gemini-2.5-flash", // Excellent for structured output and OCR correction
        messages: [
          {
            role: "system",
            content: "You are a medical assistant that always returns strict valid JSON only. Never use markdown.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.1,
        max_tokens: 800,
        response_format: { type: "json_object" }
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Request Timeout")), 15000)
      ),
    ]);

    // Raw AI text
    let text = completion.choices[0].message.content;

    // Remove markdown formatting just in case
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    console.log("AI Response:");
    console.log(text);

    // Safe JSON parsing
    try {
      const parsedData = JSON.parse(text);
      return {
        simplifiedExplanation: parsedData.simplifiedExplanation || "Analysis complete.",
        medicines: parsedData.medicines || [],
        isFallback: false
      };
    } catch (parseError) {
      console.log("JSON Parse Failed");

      // Fallback: Attempt to extract JSON from the string using regex if it's malformed
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const matchedData = JSON.parse(jsonMatch[0]);
          return {
            simplifiedExplanation: matchedData.simplifiedExplanation || "Analysis complete.",
            medicines: matchedData.medicines || [],
            isFallback: false
          };
        } catch (e) { }
      }

      return {
        simplifiedExplanation: "Prescription analyzed partially, but could not format the result.",
        medicines: [],
        rawResponse: text,
        isFallback: false,
      };
    }
  } catch (error) {
    console.error("OpenRouter Error:", error.message);
    return {
      simplifiedExplanation: "AI service temporarily unavailable.",
      medicines: [],
      isFallback: true,
    };
  }
};

module.exports = {
  simplifyPrescription,
};