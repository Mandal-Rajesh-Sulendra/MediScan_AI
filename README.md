# MediScan AI

MediScan AI is a full-stack healthcare web application that simplifies doctor prescriptions into easy-to-understand language using OCR and the Gemini API.

## Features

- **Upload & Scan**: Upload prescription images or capture them directly using your camera.
- **OCR Extraction**: Extracts handwritten or printed text from prescriptions using Tesseract.js.
- **AI Simplification**: Uses Google's Gemini API to translate complex medical jargon into simple patient-friendly language.
- **Medicine Info**: Detailed breakdown of medicines including purpose, dosage, timing, duration, side effects, and precautions.
- **Drug Interaction Warning**: Detects harmful combinations and provides warnings.
- **Dashboard**: Keep track of your scans and medical history.

## Tech Stack

- **Frontend**: React.js, Tailwind CSS, Vite, Framer Motion, Lucide React, React Dropzone, React Webcam
- **Backend**: Node.js, Express, MongoDB, Mongoose, Tesseract.js, Google Generative AI API
- **Security**: JWT for Authentication, Bcrypt for Password Hashing

## Project Structure

- `frontend/` - React frontend application
- `backend/` - Node.js Express backend API

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB running locally or a MongoDB Atlas URI
- Google Gemini API Key

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure your environment variables are configured in `backend/.env`.
4. Start the server:
   ```bash
   npm run dev
   ```
   *(Server will start on port 5000)*

### 2. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies (if you haven't already):
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

### 3. Usage

1. Open `http://localhost:5173` in your browser.
2. Click on **Scan Prescription Now**.
3. Upload an image of a prescription or use the camera to take a photo.
4. Click **Analyze Now**.
5. Wait for the OCR and Gemini API to process the image and display the simplified results.

## Error Handling & Fallbacks
- The application features robust error handling.
- If the image cannot be read, you will receive a user-friendly error.
- If the Gemini API key is missing or invalid, the system enters **Fallback Mode**, returning the raw extracted OCR text so you can still read what the computer saw!
