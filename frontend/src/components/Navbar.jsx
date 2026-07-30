import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import Logo from './Logo';
import NotificationDropdown from './NotificationDropdown';
import styles from './Navbar.module.css';

const UNREAD_POLL_MS = 60_000;

const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/about', label: 'Tentang Kami' },
  { to: '/projects', label: 'Charity' },
  { to: '/relawan', label: 'Jadi Relawan', requiresAuth: true },
];

function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuButtonRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  /**
   * Badge diisi dari endpoint ringan /notifications/unread-count.
   *
   * Sebelumnya jumlah belum dibaca hanya di-set oleh NotificationDropdown, yang
   * baru ter-mount setelah loncengnya diklik — jadi badge-nya selalu 0 dan
   * fiturnya praktis tidak terlihat.
   */
  const refreshUnread = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications/unread-count');
      setUnreadCount(data.unread_count ?? 0);
    } catch {
      /* badge bersifat pelengkap — kegagalan diabaikan tanpa mengganggu UI */
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setShowNotifications(false);
      return;
    }

    refreshUnread();
    const timer = setInterval(refreshUnread, UNREAD_POLL_MS);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  // Tutup menu mobile setiap kali pindah halaman.
  useEffect(() => {
    setMenuOpen(false);
    setShowNotifications(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkTarget = (link) =>
    link.requiresAuth && !user ? `/login?redirect=${encodeURIComponent(link.to)}` : link.to;
  const isActive = (path) =>
    path === '/' ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <div className={styles.navbarOuter}>
      <header className={styles.navbar}>
        <Link to="/" className={styles.navbarLogo}>
          <Logo size={34} decorative />
          <span className={styles.logoText}>
            <span className={styles.logoTextCare}>Care</span>
            <span className={styles.logoTextConnect}>Connect</span>
          </span>
        </Link>

        <nav
          id="primary-navigation"
          className={`${styles.navbarLinks} ${menuOpen ? styles.navbarLinksOpen : ''}`}
          aria-label="Navigasi utama"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={linkTarget(link)}
              className={`${styles.navLink} ${isActive(link.to) ? styles.navLinkActive : ''}`}
              aria-current={isActive(link.to) ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}

          {user && (
            <Link
              to="/galang-dana-saya"
              className={`${styles.navLink} ${isActive('/galang-dana-saya') ? styles.navLinkActive : ''}`}
              aria-current={isActive('/galang-dana-saya') ? 'page' : undefined}
            >
              Galang Dana Saya
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`${styles.navLink} ${isActive('/admin') ? styles.navLinkActive : ''}`}
              aria-current={isActive('/admin') ? 'page' : undefined}
            >
              Admin
            </Link>
          )}

          {menuOpen && (
            <div className={styles.mobileNavActions}>
              {user ? (
                <>
                  <span className={styles.mobileUserGreeting}>Halo, {user.name}</span>
                  <Link to="/riwayat-donasi" className="btn btn-outline btn-full">
                    Riwayat Donasi
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-outline btn-full">
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline btn-full">
                    Masuk
                  </Link>
                  <Link to="/register" className="btn btn-primary btn-full">
                    Daftar
                  </Link>
                </>
              )}
            </div>
          )}
        </nav>

        <div className={styles.navbarActions}>
          {user ? (
            <>
              <div className={styles.notificationWrapper}>
                <button
                  type="button"
                  data-notification-toggle
                  className={styles.bellBtn}
                  onClick={() => setShowNotifications((open) => !open)}
                  aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
                  aria-expanded={showNotifications}
                  aria-controls="notification-panel"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
                </button>
                {showNotifications && (
                  <NotificationDropdown
                    onClose={() => setShowNotifications(false)}
                    onUnreadCountChange={setUnreadCount}
                  />
                )}
              </div>
              <span className={styles.userGreeting}>
                Halo, <strong>{user.name}</strong>
              </span>
              <button type="button" onClick={handleLogout} className={`btn btn-outline ${styles.btnSm}`}>
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`btn btn-outline ${styles.btnSm}`}>
                Masuk
              </Link>
              <Link to="/register" className={`btn btn-primary ${styles.btnSm}`}>
                Daftar
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.hamburger}
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          <span />
          <span />
          <span />
        </button>
      </header>
    </div>
  );
}

export default Navbar;
