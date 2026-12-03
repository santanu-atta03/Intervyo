import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { IntervyoLoader } from './Loader/Loader';

export default function ProtectedRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('user') || 'null');
    } catch (error) {
      console.error('Could not read the saved account profile:', error);
    }
    setAuthenticated(!!token);
    setAgeConfirmed(!!(user?.ageConfirmedAt || user?.ageVerifiedAt));
    setLoading(false);
  }, []);

  if (loading) return <IntervyoLoader label="Checking your account" />;
  if (!authenticated) return <Navigate to="/login" replace />;
  if (!ageConfirmed) {
    return <Navigate to="/register?confirmAge=1" replace />;
  }

  return children;
}
