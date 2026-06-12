// ABOUTME: Trip list page — shows all trips and lets user create new ones
// ABOUTME: Creating a trip immediately navigates to the chat

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function TripsPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.trips.list().then(setTrips).finally(() => setLoading(false));
  }, []);

  async function createTrip() {
    const trip = await api.trips.create({ title: 'New Trip' });
    navigate(`/trips/${trip.id}`);
  }

  async function deleteTrip(e, id) {
    e.stopPropagation();
    await api.trips.delete(id);
    setTrips(ts => ts.filter(t => t.id !== id));
  }

  if (loading) return <div className="loading">Loading trips…</div>;

  return (
    <div className="trips-page">
      <header className="trips-header">
        <h1>✈️ My Trips</h1>
        <button className="btn-primary" onClick={createTrip}>+ New Trip</button>
      </header>
      {trips.length === 0 ? (
        <div className="empty-state">
          <p>No trips yet. Start planning something!</p>
          <button className="btn-primary" onClick={createTrip}>Plan a Trip</button>
        </div>
      ) : (
        <div className="trips-grid">
          {trips.map(trip => (
            <div key={trip.id} className="trip-card" onClick={() => navigate(`/trips/${trip.id}`)}>
              <div className="trip-card-body">
                <h2>{trip.title}</h2>
                {trip.destination_label && <p className="destination">{trip.destination_label}</p>}
                {trip.date_window_start && (
                  <p className="dates">
                    {trip.date_window_start} – {trip.date_window_end || '?'}
                  </p>
                )}
                {trip.max_nights && <p className="nights">Up to {trip.max_nights} nights</p>}
              </div>
              <button className="btn-danger-sm" onClick={e => deleteTrip(e, trip.id)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
