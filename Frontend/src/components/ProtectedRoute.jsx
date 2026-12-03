import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { IntervyoLoader } from './Loader/Loader';

export default function ProtectedRoute({ children, requireAge = true }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('user') || 'null');
    } catch (error) {
      console.error('Could not read the saved account profile:', error);
    }
    setAuthenticated(!!token);
    setAgeVerified(!!user?.ageVerifiedAt);
    setLoading(false);
  }, []);

  if (loading) return <IntervyoLoader label="Checking your account" />;
  if (!authenticated) return <Navigate to="/login" replace />;
  if (requireAge && !ageVerified) {
    return <Navigate to="/age-verification" replace state={{ from: location }} />;
  }

  return children;
}
