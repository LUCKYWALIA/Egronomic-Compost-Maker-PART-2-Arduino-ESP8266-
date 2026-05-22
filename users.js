import express from 'express';
import User from '../models/User.js';
import Reading from '../models/Reading.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, requireRole('admin'), async (req, res) => {
  try {
    const users = await User.find({ role: 'user' })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const activeDeviceIds = await Reading.distinct('deviceId', {
      timestamp: { $gte: new Date(Date.now() - 5 * 60 * 1000) }
    });

    res.json(users.map((user) => ({
      ...user,
      isActive: activeDeviceIds.includes(user.deviceId)
    })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

export default router;
