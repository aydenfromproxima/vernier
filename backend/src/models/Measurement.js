import mongoose from 'mongoose';

const MeasurementSchema = new mongoose.Schema({
  objectName: String,
  width_cm: Number,
  height_cm: Number,
  depth_cm: Number,
  estimatedWeight_g: Number,
  calories: Number,
  material: String,
  mode: String,
  confidence: Number,
}, { timestamps: true });

export default mongoose.model('Measurement', MeasurementSchema);    