const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

// ================================
// DRUG INTERACTION CHECKER
// ================================
// Completely separate from the main prescription AI.
// Only called when 2+ medicines are detected.
// Uses a minimal prompt for speed.

const checkDrugInteractions = async (medicineNames, language = "English") => {
  try {
    // Guard: need at least 2 medicines
    if (!medicineNames || medicineNames.length < 2) {
      return { warnings: [] };
    }

    const nameList = medicineNames.join(", ");

    const prompt = `
You are a pharmacology expert. Check for drug-drug interactions between these medicines:

Medicines: ${nameList}

For each possible harmful interaction pair, provide:
- The two medicine names involved
- Severity: "Mild", "Moderate", or "Severe"
- A short, patient-friendly warning explaining the risk

If there are no known interactions, return an empty warnings array.
Translate ALL output into ${language}.

Return ONLY valid JSON. No markdown, no code blocks, no extra text.

{
  "warnings": [
    {
      "medicineCombination": "Medicine A + Medicine B",
      "severity": "Mild | Moderate | Severe",
      "warning": "Brief patient-friendly explanation of the interaction risk"
    }
  ]
}
`;

    console.log(`💊 Checking drug interactions for: ${nameList}`);

    // API call with timeout (10s — this is a lightweight check)
    const completion = await Promise.race([
      client.chat.completions.create({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "You are a pharmacology expert. Return strict valid JSON only. Never use markdown.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.1,
        max_tokens: 400,
        response_format: { type: "json_object" },
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Interaction check timeout")), 10000)
      ),
    ]);

    let text = completion.choices[0].message.content;
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    console.log("💊 Interaction AI Response:");
    console.log(text);

    // Safe JSON parsing
    try {
      const parsed = JSON.parse(text);
      return { warnings: parsed.warnings || [] };
    } catch (parseError) {
      // Fallback: try regex extraction
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const matched = JSON.parse(jsonMatch[0]);
          return { warnings: matched.warnings || [] };
        } catch (e) { /* fall through */ }
      }
      console.warn("💊 Interaction JSON parse failed");
      return { warnings: [] };
    }
  } catch (error) {
    // Graceful fallback — interaction check failure should never break the main flow
    console.error("💊 Interaction check error:", error.message);
    return { warnings: [] };
  }
};

module.exports = { checkDrugInteractions };
