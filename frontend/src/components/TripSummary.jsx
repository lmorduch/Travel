// ABOUTME: Trip summary panel — structured data extracted by Gemini from conversation
// ABOUTME: Shows constraints, saved flight options, with pin/delete actions

export default function TripSummary({ trip, flightOptions, onPinFlight, onDeleteFlight }) {
  const hasConstraints = trip?.origin || trip?.destination_label || trip?.date_window_start || trip?.max_nights;
  const pinned = flightOptions.filter(f => f.pinned);
  const unpinned = flightOptions.filter(f => !f.pinned);

  return (
    <div className="trip-summary">
      <h3>Trip Details</h3>

      <div className="summary-section">
        {!hasConstraints ? (
          <p className="summary-empty">Details will appear here as you chat.</p>
        ) : (
          <dl className="summary-dl">
            {trip.origin && <><dt>From</dt><dd>{trip.origin}</dd></>}
            {trip.destination_label && <><dt>To</dt><dd>{trip.destination_label}</dd></>}
            {trip.date_window_start && (
              <><dt>Window</dt><dd>{trip.date_window_start} – {trip.date_window_end || '?'}</dd></>
            )}
            {trip.max_nights && <><dt>Max nights</dt><dd>{trip.max_nights}</dd></>}
            {trip.blackout_dates?.length > 0 && (
              <><dt>Blackouts</dt><dd>{trip.blackout_dates.join(', ')}</dd></>
            )}
            {trip.preferred_dates?.length > 0 && (
              <><dt>Preferred</dt><dd>{trip.preferred_dates.join(', ')}</dd></>
            )}
            {trip.notes && <><dt>Notes</dt><dd>{trip.notes}</dd></>}
          </dl>
        )}
      </div>

      {flightOptions.length > 0 && (
        <div className="summary-section">
          <h4>Flight Options</h4>
          {pinned.length > 0 && (
            <>
              <p className="section-label">Pinned</p>
              {pinned.map(f => <FlightCard key={f.id} flight={f} onPin={onPinFlight} onDelete={onDeleteFlight} />)}
            </>
          )}
          {unpinned.length > 0 && (
            <>
              {pinned.length > 0 && <p className="section-label">Other options</p>}
              {unpinned.map(f => <FlightCard key={f.id} flight={f} onPin={onPinFlight} onDelete={onDeleteFlight} />)}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function FlightCard({ flight, onPin, onDelete }) {
  return (
    <div className={`flight-card ${flight.pinned ? 'flight-pinned' : ''}`}>
      <div className="flight-price">${flight.price_usd}</div>
      <div className="flight-dates">
        {flight.outbound_date} → {flight.return_date}
        {flight.nights && <span className="flight-nights"> ({flight.nights}n)</span>}
      </div>
      {flight.airline && <div className="flight-airline">{flight.airline}</div>}
      <div className="flight-actions">
        {flight.deep_link && (
          <a className="btn-sm" href={flight.deep_link} target="_blank" rel="noreferrer">Book</a>
        )}
        <button className="btn-sm" onClick={() => onPin(flight.id, !flight.pinned)}>
          {flight.pinned ? 'Unpin' : 'Pin'}
        </button>
        <button className="btn-sm btn-danger-sm" onClick={() => onDelete(flight.id)}>✕</button>
      </div>
    </div>
  );
}
