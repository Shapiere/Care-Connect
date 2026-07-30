import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import About from './pages/About';
import AdminPage from './pages/AdminPage';
import DonasiPage from './pages/DonasiPage';
import Home from './pages/Home';
import Login from './pages/Login';
import MyProjects from './pages/MyProjects';
import NotFound from './pages/NotFound';
import ProjectDetail from './pages/ProjectDetail';
import ProjectPage from './pages/ProjectPage';
import Register from './pages/Register';
import RiwayatDonasi from './pages/RiwayatDonasi';
import VolunteerPage from './pages/VolunteerPage';

function App() {
  return (
    <div className="app-wrapper">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>
      <Navbar />
      <main id="main-content" className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/projects" element={<ProjectPage />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/donasi" element={<DonasiPage />} />
            <Route path="/relawan" element={<VolunteerPage />} />
            <Route path="/riwayat-donasi" element={<RiwayatDonasi />} />
            <Route path="/galang-dana-saya" element={<MyProjects />} />
          </Route>

          {/* Halaman admin ditutup di level routing, bukan lewat useEffect setelah render. */}
          <Route element={<ProtectedRoute requireAdmin />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>

          {/* Tanpa ini, URL yang salah (mis. link /volunteer di footer) hanya menampilkan halaman kosong. */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
