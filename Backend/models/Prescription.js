const mongoose = require('mongoose');

const MedicineSchema = new mongoose.Schema({
  name: String,
  purpose: String,
  dosage: String,
  timing: String,
  duration: String,
  sideEffects: String,
  precautions: String,
  interactionWarning: String,
});

const InteractionWarningSchema = new mongoose.Schema({
  medicineCombination: String,
  severity: String,
  warning: String,
});

const PrescriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Make it false for easier MVP testing without login
  },
  imageUrl: {
    type: String,
  },
  rawText: {
    type: String,
  },
  simplifiedExplanation: {
    type: String,
  },
  medicines: [MedicineSchema],
  drugInteractions: [InteractionWarningSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.models.Prescription || mongoose.model('Prescription', PrescriptionSchema);
