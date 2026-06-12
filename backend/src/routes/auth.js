// ABOUTME: Google OAuth sign-in and user profile routes
// ABOUTME: Accepts Google ID token from frontend, returns JWT cookie

import { Router } from 'express';
import pool from '../db.js';
import { verifyGoogleToken, makeJwt, requireAuth, COOKIE_NAME } from '../auth.js';
import { encrypt, decrypt } from '../crypto.js';

const router = Router();

const IS_PROD = process.env.NODE_ENV === 'production';

router.post('/google', async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) return res.status(400).json({ error: 'idToken required' });

  const payload = await verifyGoogleToken(idToken);

  let result = await pool.query('SELECT * FROM users WHERE google_id = $1', [payload.sub]);
  let user = result.rows[0];

  if (user) {
    await pool.query(
      'UPDATE users SET email=$1, name=$2, picture=$3 WHERE id=$4',
      [payload.email, payload.name, payload.picture, user.id]
    );
  } else {
    const ins = await pool.query(
      'INSERT INTO users (google_id, email, name, picture) VALUES ($1,$2,$3,$4) RETURNING *',
      [payload.sub, payload.email, payload.name, payload.picture]
    );
    user = ins.rows[0];
  }

  const token = makeJwt(user.id);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
  res.json({ ok: true, user: { id: user.id, email: user.email, name: user.name, picture: user.picture } });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const result = await pool.query('SELECT * FROM users WHERE id=$1', [req.userId]);
  const user = result.rows[0];
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
    has_gemini_key: !!user.gemini_api_key,
  });
});

router.put('/me', requireAuth, async (req, res) => {
  const { gemini_api_key } = req.body;
  const encrypted = gemini_api_key ? encrypt(gemini_api_key) : null;
  const result = await pool.query(
    'UPDATE users SET gemini_api_key=$1 WHERE id=$2 RETURNING *',
    [encrypted, req.userId]
  );
  const user = result.rows[0];
  res.json({ id: user.id, email: user.email, name: user.name, picture: user.picture, has_gemini_key: !!user.gemini_api_key });
});

export default router;
