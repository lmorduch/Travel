// ABOUTME: CRUD routes for trips (destination, constraints, notes)
// ABOUTME: Trips are the top-level container for a travel plan

import { Router } from 'express';
import pool from '../db.js';

const router = Router();

router.get('/', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM trips WHERE user_id=$1 ORDER BY updated_at DESC',
    [req.userId]
  );
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { title = 'New Trip' } = req.body;
  const result = await pool.query(
    'INSERT INTO trips (user_id, title) VALUES ($1,$2) RETURNING *',
    [req.userId, title]
  );
  res.status(201).json(result.rows[0]);
});

router.get('/:id', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM trips WHERE id=$1 AND user_id=$2',
    [req.params.id, req.userId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
});

router.patch('/:id', async (req, res) => {
  const trip = (await pool.query('SELECT * FROM trips WHERE id=$1 AND user_id=$2', [req.params.id, req.userId])).rows[0];
  if (!trip) return res.status(404).json({ error: 'Not found' });

  const fields = ['title','origin','destination','destination_label','date_window_start','date_window_end','max_nights','blackout_dates','preferred_dates','notes'];
  const updates = [];
  const values = [];
  let i = 1;
  for (const f of fields) {
    if (f in req.body) {
      updates.push(`${f}=$${i++}`);
      values.push(req.body[f]);
    }
  }
  if (!updates.length) return res.json(trip);
  updates.push(`updated_at=NOW()`);
  values.push(req.params.id, req.userId);
  const result = await pool.query(
    `UPDATE trips SET ${updates.join(',')} WHERE id=$${i++} AND user_id=$${i++} RETURNING *`,
    values
  );
  res.json(result.rows[0]);
});

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM trips WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ ok: true });
});

export default router;
