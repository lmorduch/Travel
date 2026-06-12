// ABOUTME: Kiwi.com Tequila API client for flight search
// ABOUTME: Supports flexible date ranges and multi-city origin search

// fetch is available globally in Node 18+

const BASE = 'https://api.tequila.kiwi.com';

// Search flights with flexible parameters
// Returns top results sorted by price
export async function searchFlights({
  origin,           // IATA code or comma-separated list e.g. "SFO,OAK"
  destination,      // IATA code e.g. "LAS"
  dateFrom,         // departure window start, DD/MM/YYYY
  dateTo,           // departure window end, DD/MM/YYYY
  returnFrom,       // return window start, DD/MM/YYYY
  returnTo,         // return window end, DD/MM/YYYY
  nightsInDstFrom = 1,
  nightsInDstTo = 7,
  maxResults = 10,
  currency = 'USD',
}) {
  const params = new URLSearchParams({
    fly_from: origin,
    fly_to: destination,
    date_from: dateFrom,
    date_to: dateTo,
    return_from: returnFrom || dateFrom,
    return_to: returnTo || dateTo,
    nights_in_dst_from: nightsInDstFrom,
    nights_in_dst_to: nightsInDstTo,
    curr: currency,
    limit: maxResults,
    sort: 'price',
    vehicle_type: 'aircraft',
  });

  const res = await fetch(`${BASE}/v2/search?${params}`, {
    headers: { apikey: process.env.KIWI_API_KEY },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kiwi API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return (data.data || []).map(f => ({
    price: f.price,
    outbound_date: f.local_departure?.split('T')[0],
    return_date: f.local_arrival?.split('T')[0],
    nights: Math.round((new Date(f.local_arrival) - new Date(f.local_departure)) / 86400000),
    airline: f.airlines?.[0],
    origin_iata: f.flyFrom,
    destination_iata: f.flyTo,
    deep_link: f.deep_link,
    legs: f.route?.map(r => ({
      from: r.flyFrom,
      to: r.flyTo,
      departure: r.local_departure,
      arrival: r.local_arrival,
      airline: r.airline,
      flight_no: r.flight_no,
    })),
  }));
}
