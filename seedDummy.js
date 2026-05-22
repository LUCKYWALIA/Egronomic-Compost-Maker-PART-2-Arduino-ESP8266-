import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import Reading from './models/Reading.js';

dotenv.config();

const demoUsers = [
  {
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: 'rahul123',
    deviceId: 'DEVICE-001',
    base: { N: 72, P: 35, K: 42, temperature: 28.4, humidity: 64 }
  },
  {
    name: 'Ananya Patel',
    email: 'ananya@example.com',
    password: 'ananya123',
    deviceId: 'DEVICE-002',
    base: { N: 34, P: 48, K: 28, temperature: 31.2, humidity: 58 }
  },
  {
    name: 'Kiran Reddy',
    email: 'kiran@example.com',
    password: 'kiran123',
    deviceId: 'DEVICE-003',
    base: { N: 112, P: 56, K: 92, temperature: 26.7, humidity: 72 }
  },
  {
    name: 'TESTER1',
    email: 'tester1@example.com',
    password: 'tester123',
    deviceId: '7',
    base: { N: 68, P: 42, K: 55, temperature: 30.2, humidity: 66 }
  }
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const makeReadings = (user, count = 14) => {
  const now = user.deviceId === '7'
    ? new Date('2026-05-13T09:00:00.000+05:30').getTime()
    : Date.now();

  return Array.from({ length: count }, (_, index) => {
    const age = count - index - 1;
    const wave = Math.sin(index / 2);
    const drift = index - count / 2;

    return {
      deviceId: user.deviceId,
      userId: user._id,
      N: Math.round(clamp(user.base.N + drift * 1.4 + wave * 4, 5, 180)),
      P: Math.round(clamp(user.base.P + drift * 0.8 + wave * 3, 5, 100)),
      K: Math.round(clamp(user.base.K + drift * 1.1 + wave * 5, 5, 150)),
      temperature: Number(clamp(user.base.temperature + wave * 1.8, 15, 42).toFixed(1)),
      humidity: Number(clamp(user.base.humidity - wave * 4 + drift * 0.4, 25, 95).toFixed(1)),
      timestamp: new Date(now - age * 30 * 60 * 1000)
    };
  });
};

const seedDummy = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set in backend/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const hashedPasswordByEmail = new Map();
    for (const demoUser of demoUsers) {
      hashedPasswordByEmail.set(demoUser.email, await bcrypt.hash(demoUser.password, 12));
    }

    const users = [];
    for (const demoUser of demoUsers) {
      const user = await User.findOneAndUpdate(
        { email: demoUser.email },
        {
          name: demoUser.name,
          email: demoUser.email,
          password: hashedPasswordByEmail.get(demoUser.email),
          role: 'user',
          deviceId: demoUser.deviceId
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );

      users.push({ ...demoUser, _id: user._id });
    }

    await Reading.deleteMany({ deviceId: { $in: demoUsers.map((user) => user.deviceId) } });
    await Reading.insertMany(users.flatMap((user) => makeReadings(user)));

    console.log('Dummy data inserted.');
    console.log('User logins:');
    demoUsers.forEach((user) => {
      console.log(`${user.email} / ${user.password} / ${user.deviceId}`);
    });
  } catch (error) {
    console.error('Dummy seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDummy();
