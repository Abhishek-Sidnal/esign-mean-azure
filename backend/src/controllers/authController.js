import User from '../models/User.js';
import { createAccessToken, createRefreshToken, verifyRefreshToken, rotateRefreshToken } from '../utils/tokens.js';
import validator from 'validator';

const COOKIE_NAME = process.env.REFRESH_TOKEN_COOKIE_NAME || 'refresh_token';
const COOKIE_MAX_AGE = Number(process.env.REFRESH_COOKIE_MAX_AGE_MS) || (30 * 24 * 60 * 60 * 1000); // 30 days

// helper to set secure cookie
// authController.js - replace setRefreshCookie implementation
const setRefreshCookie = (res, token, expiresAt) => {
  const cookieOptions = {
    httpOnly: true,
    // For local dev keep SameSite=Lax; ensure you use proxy + relative URLs so it's same-site.
    sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'lax',
    secure: process.env.NODE_ENV === 'production', // false in dev (http)
    maxAge: COOKIE_MAX_AGE,
    path: '/' // IMPORTANT: allow cookie for all /api/* calls
  };
  res.cookie(COOKIE_NAME, token, cookieOptions);
};



// register
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ msg: 'Missing fields' });
    if (!validator.isEmail(email)) return res.status(400).json({ msg: 'Invalid email' });
    if (password.length < 8) return res.status(400).json({ msg: 'Password must be >= 8 chars' });

    const user = await User.safeCreate({ name, email, password });
    // create tokens on register: optional (we'll login user automatically)
    const accessToken = createAccessToken({ id: user._id, email: user.email });
    const { token: refreshToken, expiresAt } = await createRefreshToken({ userId: user._id, ip: req.ip, userAgent: req.headers['user-agent'] });

    setRefreshCookie(res, refreshToken, expiresAt);
    return res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, plan: user.plan }, accessToken });
  } catch (err) {
    console.error('register error', err);
    return res.status(400).json({ msg: err.message || 'Registration failed' });
  }
};

// login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: 'Missing credentials' });
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ msg: 'Invalid credentials' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ msg: 'Invalid credentials' });

    // update last login
    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = createAccessToken({ id: user._id, email: user.email });
    const { token: refreshToken, expiresAt } = await createRefreshToken({ userId: user._id, ip: req.ip, userAgent: req.headers['user-agent'] });

    setRefreshCookie(res, refreshToken, expiresAt);
    return res.json({ user: { id: user._id, name: user.name, email: user.email, plan: user.plan }, accessToken });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ msg: 'Login failed' });
  }
};

// refresh token endpoint — accepts cookie only (more secure)
export const refresh = async (req, res) => {
  try {
    console.log('>>> refresh called; headers:', req.headers);
    console.log('>>> cookies:', req.cookies);
    const cookieToken = req.cookies?.[process.env.REFRESH_TOKEN_COOKIE_NAME || 'refresh_token'];
    if (!cookieToken) return res.status(401).json({ msg: 'No refresh token' });

    // verify present token in DB
    const dbToken = await verifyRefreshToken(cookieToken);
    if (!dbToken) {
      return res.status(401).json({ msg: 'Invalid or expired refresh token' });
    }

    // rotate old refresh token -> new one
    const { newToken, expiresAt } = await rotateRefreshToken({
      oldTokenHash: dbToken.tokenHash,
      userId: dbToken.user._id,
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });

    const accessToken = createAccessToken({ id: dbToken.user._id, email: dbToken.user.email });

    setRefreshCookie(res, newToken, expiresAt);
    return res.json({ accessToken });
  } catch (err) {
    console.error('refresh error', err);
    return res.status(401).json({ msg: 'Could not refresh token' });
  }
};

// logout: revoke the refresh token in cookie and clear cookie
export const logout = async (req, res) => {
  try {
    const cookieToken = req.cookies?.[process.env.REFRESH_TOKEN_COOKIE_NAME || 'refresh_token'];
    if (cookieToken) {
      const tokenHash = require('crypto').createHash('sha256').update(cookieToken).digest('hex');
      // mark any matching token(s) revoked
      await (await import('../models/RefreshToken.js')).default.updateMany({ tokenHash }, { revoked: true });
    }
    // clear cookie
    res.clearCookie(process.env.REFRESH_TOKEN_COOKIE_NAME || 'refresh_token', { path: '/api/auth' });
    return res.json({ msg: 'Logged out' });
  } catch (err) {
    console.error('logout error', err);
    return res.status(500).json({ msg: 'Logout failed' });
  }
};
