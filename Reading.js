import mongoose from 'mongoose';

const readingSchema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true, index: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    N: { type: Number, required: true, min: 0 },
    P: { type: Number, required: true, min: 0 },
    K: { type: Number, required: true, min: 0 },
    temperature: { type: Number, required: true },
    humidity: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

export default mongoose.model('Reading', readingSchema);
