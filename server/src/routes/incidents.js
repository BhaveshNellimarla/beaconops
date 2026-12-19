import { Router } from 'express';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import { createIncidentSchema, updateIncidentSchema, validate } from '../lib/validation.js';

const router = Router();
const STATUSES = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];

router.get('/summary', async (_req, res, next) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [counts] = await Incident.aggregate([
      { $group: { _id: null, total: { $sum: 1 }, active: { $sum: { $cond: [{ $ne: ['$status', 'Resolved'] }, 1, 0] } }, critical: { $sum: { $cond: [{ $and: [{ $eq: ['$severity', 'Critical'] }, { $ne: ['$status', 'Resolved'] }] }, 1, 0] } }, monitoring: { $sum: { $cond: [{ $eq: ['$status', 'Monitoring'] }, 1, 0] } }, resolved: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'Resolved'] }, { $gte: ['$resolvedAt', since] }] }, 1, 0] } } } },
    ]);
    res.json(counts ? { total: counts.total, active: counts.active, critical: counts.critical, monitoring: counts.monitoring, resolved: counts.resolved } : { total: 0, active: 0, critical: 0, monitoring: 0, resolved: 0 });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const { q = '', status = '', severity = '' } = req.query;
    if (typeof q !== 'string' || q.length > 100) return res.status(400).json({ error: 'Search must be 100 characters or fewer.' });
    if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Unsupported status filter.' });
    if (severity && !['Critical', 'High', 'Medium', 'Low'].includes(severity)) return res.status(400).json({ error: 'Unsupported severity filter.' });
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = ['title', 'service', 'owner'].map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
    }
    const incidents = await Incident.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    res.json({ data: incidents, count: incidents.length });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const input = validate(createIncidentSchema, req.body);
    const incident = await Incident.create(input);
    res.status(201).json({ data: incident });
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid incident id.' });
    const input = validate(updateIncidentSchema, req.body);
    if (input.status === 'Resolved') input.resolvedAt = new Date();
    else if (input.status) input.resolvedAt = null;
    const incident = await Incident.findByIdAndUpdate(req.params.id, { $set: input }, { returnDocument: 'after', runValidators: true });
    if (!incident) return res.status(404).json({ error: 'Incident not found.' });
    res.json({ data: incident });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid incident id.' });
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incident not found.' });
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
