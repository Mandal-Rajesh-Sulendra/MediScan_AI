const Tesseract = require('tesseract.js');

const extractTextFromImage = async (imageBuffer) => {
  try {
    console.log("Starting OCR processing...");
    const { data: { text } } = await Tesseract.recognize(
      imageBuffer,
      'eng',
      { logger: m => console.log(`OCR Progress: ${m.status} - ${Math.round(m.progress * 100)}%`) }
    );
    
    if (!text || text.trim() === '') {
      throw new Error("No text could be extracted from the image.");
    }
    
    console.log("OCR Extraction Complete!");
    console.log("Extracted Text:", text.substring(0, 200) + "...");
    return text;
  } catch (error) {
    console.error('Error in OCR processing:', error.message);
    throw new Error(`OCR Failed: ${error.message}`);
  }
};

module.exports = { extractTextFromImage };
