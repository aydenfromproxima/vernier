import { Router } from 'express';
import Measurement from '../models/Measurement.js';

const router = Router();

router.get('/', async (req, res) => {
  const items = await Measurement.find().sort({ createdAt: -1 }).limit(50);
  res.json(items);
});

router.post('/', async (req, res) => {
  const item = await Measurement.create(req.body);
  res.status(201).json(item);
});

router.get('/analytics', async (req, res) => {
  const total = await Measurement.countDocuments();
  const recent = await Measurement.find().sort({ createdAt: -1 }).limit(5);
  res.json({ total, recent });
});

export default router;