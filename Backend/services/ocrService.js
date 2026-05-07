const axios = require("axios");
const FormData = require("form-data");
const sharp = require("sharp");

// ================================
// TEXT CLEANING
// ================================

function cleanOCRText(text) {
  return text
    .replace(/\r/g, "")
    .replace(/[ ]+/g, " ")
    .replace(/\n+/g, "\n")
    .replace(/[^\w\s\-\/.,]/g, "")
    .trim();
}

// ================================
// SMART MEDICINE EXTRACTION
// ================================

function extractMedicineLines(text) {

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const filteredLines = lines.filter(
    (line) => {

      // Ignore tiny lines
      if (line.length < 4) {
        return false;
      }

      // Ignore huge garbage lines
      if (line.length > 100) {
        return false;
      }

      return true;
    }
  );

  return filteredLines.join("\n");
}

// ================================
// IMAGE PREPROCESSING
// ================================

async function preprocessImage(imageBuffer) {

  return await sharp(imageBuffer)
    .resize({ width: 1400 })
    .grayscale()
    .normalize()
    .sharpen()
    .toBuffer();
}

// ================================
// OCR EXTRACTION
// ================================

const extractTextFromImage = async (
  imageBuffer
) => {

  try {

    console.log("Preprocessing image...");

    const processedImage =
      await preprocessImage(imageBuffer);

    console.log("Sending image to OCR API...");

    const formData = new FormData();

    formData.append(
      "file",
      processedImage,
      "prescription.jpg"
    );

    formData.append(
      "language",
      "eng"
    );

    formData.append(
      "isOverlayRequired",
      "false"
    );

    formData.append(
      "OCREngine",
      "2"
    );

    formData.append(
      "scale",
      "true"
    );

    const response = await axios.post(
      "https://api.ocr.space/parse/image",
      formData,
      {
        headers: {
          apikey:
            process.env.OCR_SPACE_API_KEY,

          ...formData.getHeaders(),
        },

        maxBodyLength: Infinity,
      }
    );

    // Raw OCR text
    const parsedText =
      response.data?.ParsedResults?.[0]
        ?.ParsedText || "";

    if (!parsedText.trim()) {
      throw new Error(
        "No text extracted"
      );
    }

    console.log("RAW OCR:");
    console.log(parsedText);

    // Clean OCR
    const cleanedText =
      cleanOCRText(parsedText);

    console.log("CLEANED OCR:");
    console.log(cleanedText);

    // Structured extraction
    const structuredText =
      extractMedicineLines(cleanedText);

    console.log("STRUCTURED OCR:");
    console.log(structuredText);

    // Smart fallback
    if (
      !structuredText ||
      structuredText.length < 10
    ) {

      console.log(
        "Using cleaned OCR fallback..."
      );

      return cleanedText;
    }

    console.log("OCR Complete");

    return structuredText;

  } catch (error) {

    console.error(
      "OCR API Error:",
      error.message
    );

    throw new Error(
      `OCR Failed: ${error.message}`
    );
  }
};

module.exports = {
  extractTextFromImage,
};