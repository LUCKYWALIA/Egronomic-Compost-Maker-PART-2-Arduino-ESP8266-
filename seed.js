import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const email = process.env.ADMIN_EMAIL || 'admin@example.com';
    const existing = await User.findOne({ email });

    if (existing) {
      console.log(`Admin already exists: ${email}`);
      return;
    }

    const password = process.env.ADMIN_PASSWORD || 'admin12345';
    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: process.env.ADMIN_NAME || 'Admin',
      email,
      password: hashedPassword,
      role: 'admin'
    });

    console.log(`Admin created: ${email}`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
