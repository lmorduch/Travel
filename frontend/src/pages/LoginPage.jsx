// ABOUTME: Google sign-in landing page
// ABOUTME: Uses Google Identity Services GSI button

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage() {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!window.google) return;
    window.google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        await loginWithGoogle(credential);
        navigate('/');
      },
    });
    window.google.accounts.id.renderButton(
      document.getElementById('gsi-button'),
      { theme: 'outline', size: 'large', text: 'signin_with' }
    );
  }, [loginWithGoogle, navigate]);

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>✈️ Travel Planner</h1>
        <p>Plan trips through conversation. Let AI find you the best deals.</p>
        <div id="gsi-button" />
      </div>
      <script src="https://accounts.google.com/gsi/client" async />
    </div>
  );
}
