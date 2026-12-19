import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  service: { type: String, required: true, trim: true, maxlength: 60 },
  severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], required: true },
  status: { type: String, enum: ['Investigating', 'Identified', 'Monitoring', 'Resolved'], default: 'Investigating' },
  owner: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

incidentSchema.index({ status: 1, severity: 1, updatedAt: -1 });

export default mongoose.model('Incident', incidentSchema);
