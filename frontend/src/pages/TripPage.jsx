// ABOUTME: Main trip view — chat panel on left, trip summary on right
// ABOUTME: The core UI: conversation drives the structured data in the summary

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import ChatPanel from '../components/ChatPanel.jsx';
import TripSummary from '../components/TripSummary.jsx';

export default function TripPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [messages, setMessages] = useState([]);
  const [flightOptions, setFlightOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([
      api.trips.get(id),
      api.chat.messages(id),
      api.flights.list(id),
    ]).then(([trip, msgs, flights]) => {
      setTrip(trip);
      setMessages(msgs);
      setFlightOptions(flights);
    }).catch(() => navigate('/')).finally(() => setLoading(false));
  }, [id, navigate]);

  async function sendMessage(text) {
    // Optimistically add user message
    setMessages(ms => [...ms, { role: 'user', content: text }]);
    setSending(true);
    try {
      const { reply, trip: updatedTrip, flight_options } = await api.chat.send(id, text);
      setMessages(ms => [...ms, { role: 'assistant', content: reply }]);
      if (updatedTrip) setTrip(updatedTrip);
      if (flight_options) setFlightOptions(flight_options);
    } catch (err) {
      setMessages(ms => [...ms, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setSending(false);
    }
  }

  async function pinFlight(flightId, pinned) {
    const updated = await api.flights.pin(id, flightId, pinned);
    setFlightOptions(fs => fs.map(f => f.id === flightId ? updated : f));
  }

  async function deleteFlight(flightId) {
    await api.flights.delete(id, flightId);
    setFlightOptions(fs => fs.filter(f => f.id !== flightId));
  }

  if (loading) return <div className="loading">Loading trip…</div>;

  return (
    <div className="trip-page">
      <div className="trip-layout">
        <ChatPanel
          trip={trip}
          messages={messages}
          sending={sending}
          onSend={sendMessage}
          onBack={() => navigate('/')}
        />
        <TripSummary
          trip={trip}
          flightOptions={flightOptions}
          onPinFlight={pinFlight}
          onDeleteFlight={deleteFlight}
        />
      </div>
    </div>
  );
}
