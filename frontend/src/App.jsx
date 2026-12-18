import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';

const About = lazy(() => import('./pages/About'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const Login = lazy(() => import('./pages/Login'));
const MyProjects = lazy(() => import('./pages/MyProjects'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const ProjectPage = lazy(() => import('./pages/ProjectPage'));
const Register = lazy(() => import('./pages/Register'));
const RiwayatDonasi = lazy(() => import('./pages/RiwayatDonasi'));
const VolunteerPage = lazy(() => import('./pages/VolunteerPage'));

const AUTH_ROUTES = new Set(['/login', '/register']);
const OPERATE_PREFIXES = ['/admin', '/riwayat-donasi', '/galang-dana-saya', '/relawan'];

function DonasiRedirect() {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('project_id')?.trim();

  if (projectId) {
    return <Navigate to={`/projects/${encodeURIComponent(projectId)}?donate=1`} replace />;
  }

  return <Navigate to="/projects" replace />;
}

function RouteFallback() {
  return (
    <div className="min-h-[60dvh] bg-canvas" role="status" aria-busy="true">
      <span className="sr-only">Memuat halaman…</span>
      <div className="h-0.5 w-full overflow-hidden bg-surface-subtle">
        <div className="h-full w-1/3 animate-pulse bg-verified" />
      </div>
      <div className="container space-y-6 py-10">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-surface-subtle" />
        <div className="grid gap-6 pt-4 md:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-64 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-64 animate-pulse rounded-2xl bg-surface-subtle" />
        </div>
      </div>
    </div>
  );
}

function matchesPrefix(pathname, prefixes) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function App() {
  const { pathname } = useLocation();
  const isAuthRoute = AUTH_ROUTES.has(pathname);
  const isOperateRoute = matchesPrefix(pathname, OPERATE_PREFIXES);

  return (
    <div className="app-wrapper">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      {!isAuthRoute && <Navbar />}

      <main id="main-content" className="main-content">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/projects" element={<ProjectPage />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/relawan" element={<VolunteerPage />} />
            <Route path="/donasi" element={<DonasiRedirect />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/riwayat-donasi" element={<RiwayatDonasi />} />
              <Route path="/galang-dana-saya" element={<MyProjects />} />
            </Route>

            {/* Penjagaan rute admin di level router; otorisasi tetap ditegakkan di backend. */}
            <Route element={<ProtectedRoute requireAdmin />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      {!isAuthRoute && <Footer variant={isOperateRoute ? 'utility' : 'editorial'} />}
    </div>
  );
}

export default App;
