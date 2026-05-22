import express from 'express';
import Reading from '../models/Reading.js';
import User from '../models/User.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

const parseDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

router.post('/ingest', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (!process.env.INGEST_API_KEY || apiKey !== process.env.INGEST_API_KEY) {
      return res.status(401).json({ message: 'Invalid ingest API key' });
    }

    const { deviceId, N, P, K, temperature, humidity, timestamp } = req.body;
    const values = [N, P, K, temperature, humidity];

    if (!deviceId || values.some((value) => typeof value !== 'number' || Number.isNaN(value))) {
      return res.status(400).json({ message: 'deviceId, N, P, K, temperature and humidity are required numeric fields' });
    }

    const user = await User.findOne({ deviceId, role: 'user' });
    if (!user) {
      return res.status(404).json({ message: 'No user registered for this device ID' });
    }

    const readingTimestamp = parseDate(timestamp);

    const reading = await Reading.create({
      deviceId,
      userId: user._id,
      N,
      P,
      K,
      temperature,
      humidity,
      ...(readingTimestamp ? { timestamp: readingTimestamp } : {})
    });

    res.status(201).json({ message: 'Reading stored', reading });
  } catch (error) {
    res.status(500).json({ message: 'Failed to ingest reading' });
  }
});

router.get('/mine', protect, requireRole('user'), async (req, res) => {
  try {
    const readings = await Reading.find({ userId: req.user._id })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    res.json(readings.reverse());
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch readings' });
  }
});

router.get('/all', protect, requireRole('admin'), async (req, res) => {
  try {
    const { userId, startDate, endDate } = req.query;
    const query = {};

    if (userId) query.userId = userId;

    const start = parseDate(startDate);
    const end = parseDate(endDate);
    if (start || end) {
      query.timestamp = {};
      if (start) query.timestamp.$gte = start;
      if (end) {
        end.setHours(23, 59, 59, 999);
        query.timestamp.$lte = end;
      }
    }

    const readings = await Reading.find(query)
      .populate('userId', 'name email deviceId')
      .sort({ timestamp: -1 })
      .lean();

    res.json(readings);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch all readings' });
  }
});

export default router;
