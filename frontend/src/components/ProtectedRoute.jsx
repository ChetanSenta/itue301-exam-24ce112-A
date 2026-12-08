import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ role }) {
  const auth = useAuth();
  if (!auth.token) return <Navigate to="/" replace />;
  if (auth.role !== role) {
    const home = auth.role === 'agent' ? '/agent' : '/my-parcels';
    return <Navigate to={home} replace />;
  }
  return <Outlet />;
}
