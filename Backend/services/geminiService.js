const { GoogleGenerativeAI } = require('@google/generative-ai');

const simplifyPrescription = async (rawText, language = "English") => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY' || apiKey.includes('AIzaSyA-rwiEVrUcrLyVflmZLX0Bnc2k_Ta4HHs')) {
       // Since the user has a placeholder or an invalid key from .env, return a graceful fallback
       console.log("Using fallback: Gemini API Key is missing or default.");
       return {
          simplifiedExplanation: "Fallback Mode: We extracted the text from your prescription, but the AI API key is not configured to simplify it.",
          medicines: [],
          isFallback: true
       };
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are a medical assistant. Convert this prescription text into simple patient-friendly language. 
    Explain medicine purpose, dosage, timing, duration, side effects, and precautions clearly. Also detect any potential drug interaction warnings.
    IMPORTANT: Translate ALL the output into ${language}. The JSON values MUST be in ${language}.
    
    Here is the prescription raw text:
    "${rawText}"
    
    Return ONLY a JSON object with this exact structure:
    {
      "simplifiedExplanation": "Overall summary of the prescription translated into ${language}",
      "medicines": [
        {
          "name": "Medicine Name",
          "purpose": "What it is used for",
          "dosage": "How much to take (e.g., 500mg)",
          "timing": "When to take it (e.g., Once daily after food)",
          "duration": "For how many days",
          "sideEffects": "Possible side effects",
          "precautions": "Any safety precautions",
          "interactionWarning": "Any harmful combinations or warnings"
        }
      ]
    }`;

    console.log("Sending text to Gemini API...");
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text();
    
    // Clean up the response in case it contains markdown formatting
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(text);
  } catch (error) {
    console.error('Error with Gemini API:', error.message);
    throw new Error(`AI Processing Failed: ${error.message}`);
  }
};

module.exports = { simplifyPrescription };
