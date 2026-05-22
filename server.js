import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import dataRoutes from './routes/data.js';
import usersRoutes from './routes/users.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'soil-monitor-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/users', usersRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const start = async () => {
  try {
    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || !process.env.INGEST_API_KEY) {
      throw new Error('MONGODB_URI, JWT_SECRET and INGEST_API_KEY must be set');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    app.listen(port, () => {
      console.log(`Soil monitor API running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

start();
