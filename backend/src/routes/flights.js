// ABOUTME: Flight options CRUD — pin, unpin, delete saved flight results
// ABOUTME: Reads/writes flight_options table for a trip

import { Router } from 'express';
import pool from '../db.js';

const router = Router();

router.get('/:tripId/flights', async (req, res) => {
  const trip = (await pool.query('SELECT id FROM trips WHERE id=$1 AND user_id=$2', [req.params.tripId, req.userId])).rows[0];
  if (!trip) return res.status(404).json({ error: 'Not found' });
  const result = await pool.query(
    'SELECT * FROM flight_options WHERE trip_id=$1 ORDER BY price_usd ASC',
    [req.params.tripId]
  );
  res.json(result.rows);
});

router.patch('/:tripId/flights/:flightId', async (req, res) => {
  const { pinned } = req.body;
  const result = await pool.query(
    `UPDATE flight_options SET pinned=$1
     WHERE id=$2 AND trip_id IN (SELECT id FROM trips WHERE id=$3 AND user_id=$4)
     RETURNING *`,
    [pinned, req.params.flightId, req.params.tripId, req.userId]
  );
  res.json(result.rows[0]);
});

router.delete('/:tripId/flights/:flightId', async (req, res) => {
  await pool.query(
    `DELETE FROM flight_options WHERE id=$1 AND trip_id IN (SELECT id FROM trips WHERE id=$2 AND user_id=$3)`,
    [req.params.flightId, req.params.tripId, req.userId]
  );
  res.json({ ok: true });
});

export default router;
