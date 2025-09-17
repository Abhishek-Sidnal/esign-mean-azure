import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import cookieParser from 'cookie-parser';

dotenv.config();

const app = express();
app.use(cookieParser());

const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(express.json({ limit: '10mb' }));

// CORS: allow your frontend origin and allow credentials for cookies
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true
}));

// connect DB
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('MongoDB error', err));

// health
app.get('/api', (req, res) => res.json({ message: 'Backend OK' }));

// auth routes
app.use('/api/auth', authRoutes);

// example protected route
import authMiddleware from './middleware/auth.js';
app.get('/api/protected', authMiddleware, (req, res) => {
  res.json({ msg: 'Protected content', user: req.user });
});

// global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled:', err);
  res.status(500).json({ msg: 'Server error' });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
