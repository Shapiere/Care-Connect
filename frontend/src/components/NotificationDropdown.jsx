import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import styles from './NotificationDropdown.module.css';

export default function NotificationDropdown({ onClose, onUnreadCountChange }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dropdownRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications ?? []);
      onUnreadCountChange?.(data.unread_count ?? 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      // Tombol lonceng menangani toggle-nya sendiri; abaikan klik di sana.
      if (event.target.closest('[data-notification-toggle]')) return;
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) onClose();
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const markAsRead = async (id, isRead) => {
    if (isRead) return;

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));

    try {
      const { data } = await api.patch(`/notifications/${id}/read`);
      onUnreadCountChange?.(data.unread_count);
    } catch {
      // Server jadi sumber kebenaran: ambil ulang bila update optimistis gagal.
      load();
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await api.patch('/notifications/read-all');
      onUnreadCountChange?.(0);
    } catch {
      load();
    }
  };

  const hasUnread = notifications.some((n) => !n.is_read);
  const retryLoad = () => {
    setError('');
    setLoading(true);
    load();
  };

  return (
    <div id="notification-panel" className={styles.dropdown} ref={dropdownRef} role="dialog" aria-label="Notifikasi">
      <div className={styles.header}>
        <span>Notifikasi</span>
        {hasUnread && (
          <button type="button" className={styles.markAllBtn} onClick={markAllAsRead}>
            Tandai semua dibaca
          </button>
        )}
      </div>
      <div className={styles.list} aria-live="polite" aria-busy={loading}>
        {loading ? (
          <div className={styles.empty}>Memuat...</div>
        ) : error ? (
          <div className={styles.errorState} role="alert">
            <p>{error}</p>
            <button type="button" onClick={retryLoad}>
              Coba lagi
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className={styles.empty}>Belum ada notifikasi</div>
        ) : (
          notifications.map((n) => (
            <button
              type="button"
              key={n.id}
              className={`${styles.item} ${!n.is_read ? styles.itemUnread : ''}`}
              onClick={() => markAsRead(n.id, n.is_read)}
            >
              <div className={styles.titleRow}>
                <span className={styles.title}>{n.title}</span>
                {!n.is_read && <span className={styles.unreadDot} />}
              </div>
              <div className={styles.message}>{n.message}</div>
              <div className={styles.date}>{formatDateTime(n.created_at)}</div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
