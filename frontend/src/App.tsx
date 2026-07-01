import React, { useEffect, useState } from 'react';
import Login from './pages/Login';
import Organizer from './pages/Organizer';

export default function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/auth/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setUserId(d.user?.id ?? null))
      .catch(() => setUserId(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 18, color: '#888' }}>Loading...</div>;
  return userId ? <Organizer onLogout={() => setUserId(null)} /> : <Login />;
}
