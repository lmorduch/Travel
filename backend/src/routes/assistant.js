// ABOUTME: Gemini-powered trip planning assistant with tool use
// ABOUTME: Conversation → structured trip data via function calling

import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db.js';
import { decrypt } from '../crypto.js';
import { searchFlights } from '../kiwi.js';

const router = Router();

async function getUserApiKey(userId) {
  const result = await pool.query('SELECT gemini_api_key FROM users WHERE id=$1', [userId]);
  const encrypted = result.rows[0]?.gemini_api_key;
  return encrypted ? decrypt(encrypted) : null;
}

function buildSystemPrompt(trip) {
  const constraints = [];
  if (trip.origin) constraints.push(`Origin: ${trip.origin}`);
  if (trip.destination_label || trip.destination) constraints.push(`Destination: ${trip.destination_label || trip.destination}`);
  if (trip.date_window_start) constraints.push(`Travel window: ${trip.date_window_start} – ${trip.date_window_end || '?'}`);
  if (trip.max_nights) constraints.push(`Max nights: ${trip.max_nights}`);
  if (trip.blackout_dates?.length) constraints.push(`Blackout dates: ${JSON.stringify(trip.blackout_dates)}`);
  if (trip.preferred_dates?.length) constraints.push(`Preferred dates: ${JSON.stringify(trip.preferred_dates)}`);
  if (trip.notes) constraints.push(`Notes: ${trip.notes}`);

  return `You are an enthusiastic, practical trip planning assistant. You help users find great flights and plan trips.

CURRENT TRIP: ${trip.title}
${constraints.length ? constraints.join('\n') : 'No constraints set yet — help the user figure them out.'}

YOUR ROLE:
- Have a natural conversation to understand what the user wants
- When you learn constraints (origin, destination, dates, budget, preferences), use update_trip to save them
- Use search_flights to find actual flight options — be proactive about searching when you have enough info
- When you find good results, highlight the best options clearly (price, dates, tradeoffs)
- Use save_flight_option to pin standout results so the user can see them outside the chat
- Flexible dates = better prices — always try a few windows and report the tradeoffs
- Be opinionated: give a recommendation with reasoning, don't just dump a list
- Keep it conversational and fun — travel planning should be exciting`;
}

const tools = [
  {
    functionDeclarations: [
      {
        name: 'update_trip',
        description: 'Update the trip with structured constraints learned from the conversation. Call this whenever you learn something concrete: origin airport, destination, date window, max nights, blackout dates, preferred dates, budget, or notes.',
        parameters: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'A descriptive trip title e.g. "Vegas Weekend Aug"' },
            origin: { type: 'string', description: 'Origin airport IATA code or comma-separated codes e.g. "SFO,OAK"' },
            destination: { type: 'string', description: 'Destination IATA code e.g. "LAS"' },
            destination_label: { type: 'string', description: 'Human-readable destination e.g. "Las Vegas"' },
            date_window_start: { type: 'string', description: 'Start of travel window, YYYY-MM-DD' },
            date_window_end: { type: 'string', description: 'End of travel window, YYYY-MM-DD' },
            max_nights: { type: 'integer', description: 'Maximum nights away' },
            blackout_dates: { type: 'array', items: { type: 'string' }, description: 'Dates or weeks to avoid, YYYY-MM-DD format' },
            preferred_dates: { type: 'array', items: { type: 'string' }, description: 'Preferred travel dates, YYYY-MM-DD format' },
            notes: { type: 'string', description: 'Free-form notes, preferences, constraints not captured elsewhere' },
          },
        },
      },
      {
        name: 'search_flights',
        description: 'Search for flights using Kiwi. Use this to find real options. Try multiple windows and night counts to surface cheap fares. Flexible dates almost always unlock lower prices.',
        parameters: {
          type: 'object',
          properties: {
            origin: { type: 'string', description: 'IATA code(s), comma-separated e.g. "SFO,OAK"' },
            destination: { type: 'string', description: 'IATA code e.g. "LAS"' },
            date_from: { type: 'string', description: 'Search window start, DD/MM/YYYY' },
            date_to: { type: 'string', description: 'Search window end, DD/MM/YYYY' },
            nights_min: { type: 'integer', description: 'Minimum nights at destination' },
            nights_max: { type: 'integer', description: 'Maximum nights at destination' },
          },
          required: ['origin', 'destination', 'date_from', 'date_to'],
        },
      },
      {
        name: 'save_flight_option',
        description: 'Save a noteworthy flight option so the user can see it in the trip summary panel. Use this for the best 2-4 results worth remembering.',
        parameters: {
          type: 'object',
          properties: {
            source: { type: 'string', description: 'Source e.g. "kiwi"' },
            price_usd: { type: 'number' },
            outbound_date: { type: 'string', description: 'YYYY-MM-DD' },
            return_date: { type: 'string', description: 'YYYY-MM-DD' },
            nights: { type: 'integer' },
            airline: { type: 'string' },
            origin_iata: { type: 'string' },
            destination_iata: { type: 'string' },
            deep_link: { type: 'string' },
          },
          required: ['price_usd', 'outbound_date', 'return_date'],
        },
      },
    ],
  },
];

async function executeTool(name, args, tripId, userId) {
  if (name === 'update_trip') {
    const fields = ['title','origin','destination','destination_label','date_window_start','date_window_end','max_nights','blackout_dates','preferred_dates','notes'];
    const updates = [];
    const values = [];
    let i = 1;
    for (const f of fields) {
      if (f in args) {
        updates.push(`${f}=$${i++}`);
        values.push(args[f]);
      }
    }
    if (!updates.length) return { ok: true };
    updates.push('updated_at=NOW()');
    values.push(tripId, userId);
    const result = await pool.query(
      `UPDATE trips SET ${updates.join(',')} WHERE id=$${i++} AND user_id=$${i++} RETURNING *`,
      values
    );
    return { ok: true, trip: result.rows[0] };
  }

  if (name === 'search_flights') {
    const results = await searchFlights({
      origin: args.origin,
      destination: args.destination,
      dateFrom: args.date_from,
      dateTo: args.date_to,
      nightsInDstFrom: args.nights_min ?? 1,
      nightsInDstTo: args.nights_max ?? 7,
    });
    return { results, count: results.length };
  }

  if (name === 'save_flight_option') {
    await pool.query(
      `INSERT INTO flight_options (trip_id, source, price_usd, outbound_date, return_date, nights, airline, origin_iata, destination_iata, deep_link)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [tripId, args.source || 'kiwi', args.price_usd, args.outbound_date, args.return_date, args.nights, args.airline, args.origin_iata, args.destination_iata, args.deep_link]
    );
    return { ok: true };
  }

  return { error: 'Unknown tool' };
}

// GET /api/trips/:tripId/messages — load chat history
router.get('/:tripId/messages', async (req, res) => {
  const trip = (await pool.query('SELECT id FROM trips WHERE id=$1 AND user_id=$2', [req.params.tripId, req.userId])).rows[0];
  if (!trip) return res.status(404).json({ error: 'Not found' });

  const result = await pool.query(
    'SELECT role, content, created_at FROM messages WHERE trip_id=$1 ORDER BY created_at ASC',
    [req.params.tripId]
  );
  res.json(result.rows);
});

// POST /api/trips/:tripId/chat — send a message, get AI response
router.post('/:tripId/chat', async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: 'message required' });

  const trip = (await pool.query('SELECT * FROM trips WHERE id=$1 AND user_id=$2', [req.params.tripId, req.userId])).rows[0];
  if (!trip) return res.status(404).json({ error: 'Not found' });

  const apiKey = await getUserApiKey(req.userId) || process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(401).json({ error: 'No Gemini API key configured', code: 'NO_API_KEY' });

  // Save user message
  await pool.query('INSERT INTO messages (trip_id, role, content) VALUES ($1,$2,$3)', [trip.id, 'user', message]);

  // Load history for context
  const history = (await pool.query(
    'SELECT role, content FROM messages WHERE trip_id=$1 ORDER BY created_at ASC OFFSET 0 LIMIT 50',
    [trip.id]
  )).rows;

  const geminiHistory = history.slice(0, -1).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction: buildSystemPrompt(trip),
      tools,
    });

    const chat = model.startChat({ history: geminiHistory });
    let result = await chat.sendMessage(message);
    let response = result.response;

    // Agentic tool loop
    while (response.functionCalls()?.length > 0) {
      const toolResults = [];
      for (const call of response.functionCalls()) {
        const output = await executeTool(call.name, call.args, trip.id, req.userId);
        toolResults.push({ functionResponse: { name: call.name, response: output } });
      }
      result = await chat.sendMessage(toolResults);
      response = result.response;
    }

    const reply = response.text();

    // Save assistant message
    await pool.query('INSERT INTO messages (trip_id, role, content) VALUES ($1,$2,$3)', [trip.id, 'assistant', reply]);

    // Return updated trip so frontend can refresh the summary panel
    const updatedTrip = (await pool.query('SELECT * FROM trips WHERE id=$1', [trip.id])).rows[0];
    const flightOptions = (await pool.query(
      'SELECT * FROM flight_options WHERE trip_id=$1 ORDER BY price_usd ASC',
      [trip.id]
    )).rows;

    res.json({ reply, trip: updatedTrip, flight_options: flightOptions });
  } catch (err) {
    console.error('Gemini error:', err);
    res.status(500).json({ error: err?.message || 'AI request failed' });
  }
});

export default router;
