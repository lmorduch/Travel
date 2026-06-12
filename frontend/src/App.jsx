// ABOUTME: Root app component — handles routing and auth gating
// ABOUTME: Chat-first: landing is either login or trip list

import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.jsx';
import TripsPage from './pages/TripsPage.jsx';
import TripPage from './pages/TripPage.jsx';

export default function App() {
  const { user } = useAuth();

  if (user === undefined) {
    return <div className="loading">Loading…</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={user ? <TripsPage /> : <Navigate to="/login" replace />} />
      <Route path="/trips/:id" element={user ? <TripPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
