// ABOUTME: Express app entry point
// ABOUTME: Mounts all routes and initializes the database

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db.js';
import { requireAuth } from './auth.js';
import authRouter from './routes/auth.js';
import tripsRouter from './routes/trips.js';
import assistantRouter from './routes/assistant.js';
import flightsRouter from './routes/flights.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);

app.use(requireAuth);
app.use('/api/trips', tripsRouter);
app.use('/api/trips', assistantRouter);
app.use('/api/trips', flightsRouter);

// Serve frontend in production
const frontendDist = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

initDb()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch(err => { console.error('DB init failed:', err); process.exit(1); });
