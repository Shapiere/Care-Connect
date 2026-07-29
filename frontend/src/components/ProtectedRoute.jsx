import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Penjaga route.
 *
 * `requireAdmin` menutup /admin di level routing. Sebelumnya halaman admin
 * hanya memanggil navigate('/') di dalam useEffect — komponennya tetap
 * ter-mount lebih dulu dan sempat menembak endpoint admin.
 *
 * Ini kenyamanan UI, bukan kontrol keamanan: otorisasi sebenarnya ada di
 * roleMiddleware('admin') pada backend.
 */
export default function ProtectedRoute({ requireAdmin = false }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
