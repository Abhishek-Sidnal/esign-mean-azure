import express from 'express';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { register, login, refresh, logout } from '../controllers/authController.js';

const router = express.Router();

// limit brute force: 5 reqs / 5 minutes per IP for auth sensitive endpoints
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { msg: 'Too many auth attempts, try again later.' }
});

router.use(cookieParser()); // parse cookies (needed for refresh)
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/refresh', refresh); // refresh uses cookie only
router.post('/logout', logout);

export default router;
