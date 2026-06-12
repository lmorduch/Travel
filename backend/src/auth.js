// ABOUTME: Google OAuth flow and JWT middleware
// ABOUTME: Mirrors the Plants auth pattern

import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const COOKIE_NAME = 'travel_token';

export function makeJwt(userId) {
  return jwt.sign({ user_id: userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

export async function verifyGoogleToken(idToken) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  return ticket.getPayload();
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.travel_token || req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.user_id;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
