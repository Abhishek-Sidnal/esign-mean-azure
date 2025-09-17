import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import RefreshToken from '../models/RefreshToken.js';

/**
 * Access token = JWT signed with ACCESS_TOKEN_SECRET
 * Refresh token = opaque random string which we store hashed in DB
 */

const createAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES || '15m'
  });
};

const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    return null;
  }
};

// create opaque refresh token and save hashed version in DB
const createRefreshToken = async ({ userId, ip = null, userAgent = null }) => {
  // create secure random token (opaque)
  const token = crypto.randomBytes(64).toString('hex'); // 128 char hex
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const expiresInDays = parseInt(process.env.REFRESH_TOKEN_DAYS || '30', 10);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  const rt = new RefreshToken({
    user: userId,
    tokenHash,
    issuedAt: new Date(),
    expiresAt,
    ip,
    userAgent
  });
  await rt.save();

  return { token, expiresAt };
};

// rotate refresh token: mark old revoked and insert replacement hashed token
const rotateRefreshToken = async ({ oldTokenHash, userId, ip, userAgent }) => {
  // oldTokenHash = sha256(oldToken)
  const expiresInDays = parseInt(process.env.REFRESH_TOKEN_DAYS || '30', 10);
  const newToken = crypto.randomBytes(64).toString('hex');
  const newTokenHash = crypto.createHash('sha256').update(newToken).digest('hex');
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  // atomically mark old token revoked and create new
  const old = await RefreshToken.findOne({ tokenHash: oldTokenHash, user: userId, revoked: false });
  if (!old) throw new Error('Invalid refresh token');

  old.revoked = true;
  old.replacedByTokenHash = newTokenHash;
  await old.save();

  const newRt = new RefreshToken({
    user: userId,
    tokenHash: newTokenHash,
    issuedAt: new Date(),
    expiresAt,
    ip,
    userAgent
  });
  await newRt.save();

  return { newToken, expiresAt };
};

// verify refresh token (opaque) by hashing and looking up DB
const verifyRefreshToken = async (token) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const dbToken = await RefreshToken.findOne({ tokenHash }).populate('user');
  if (!dbToken || dbToken.revoked) return null;
  if (dbToken.expiresAt < new Date()) return null;
  return dbToken;
};

export {
  createAccessToken,
  verifyAccessToken,
  createRefreshToken,
  verifyRefreshToken,
  rotateRefreshToken
};
