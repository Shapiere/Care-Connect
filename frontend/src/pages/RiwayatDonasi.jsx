import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton, SkeletonGroup, SkeletonListItem } from '../components/Skeleton';
import { api } from '../lib/api';
import { formatDate, formatRupiah } from '../lib/format';
import styles from './RiwayatDonasi.module.css';

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'success', label: 'Terverifikasi' },
  { key: 'failed', label: 'Ditolak' },
];

// Selebar label tiap tab, jadi deretan pil tidak bergeser saat tab asli muncul.
const SKELETON_TAB_WIDTHS = [86, 112, 134, 96];
const SKELETON_ITEMS = [0, 1, 2, 3];

const STATUS_META = {
  success: { label: 'Terverifikasi', className: 'badgeSuccess' },
  failed: { label: 'Ditolak', className: 'badgeFailed' },
  pending: { label: 'Menunggu', className: 'badgePending' },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  return <span className={`${styles.badge} ${styles[meta.className]}`}>{meta.label}</span>;
}

function HeartIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

/**
 * Kerangka halaman riwayat: kartu ringkasan, deretan tab, lalu daftar donasi.
 *
 * Tab ikut dikerangkakan walaupun labelnya statis, sebab tab asli baru dirender
 * setelah data datang — tanpa ini daftar di bawahnya akan tersentak ke bawah.
 */
function RiwayatDonasiSkeleton() {
  return (
    <SkeletonGroup label="Memuat riwayat donasi...">
      <div className={styles.skeletonSummary}>
        <Skeleton width={168} height={14} />
        <Skeleton width={224} height={34} />
      </div>

      <div className={styles.tabs}>
        {SKELETON_TAB_WIDTHS.map((width) => (
          <Skeleton key={width} width={width} height={34} radius="var(--radius-full)" />
        ))}
      </div>

      <div className={styles.list}>
        {SKELETON_ITEMS.map((key) => (
          <SkeletonListItem key={key} />
        ))}
      </div>
    </SkeletonGroup>
  );
}

export default function RiwayatDonasi() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('semua');

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/donations', { signal: controller.signal })
      .then(({ data }) => setDonations(data ?? []))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const filtered = useMemo(
    () => (activeTab === 'semua' ? donations : donations.filter((d) => d.status === activeTab)),
    [donations, activeTab],
  );

  /**
   * Hanya donasi terverifikasi yang dijumlahkan.
   * Versi sebelumnya menjumlahkan semua baris, termasuk yang masih menunggu dan
   * yang ditolak — angkanya lebih besar dari yang benar-benar tersalurkan.
   */
  const verifiedTotal = useMemo(
    () => donations.filter((d) => d.status === 'success').reduce((sum, d) => sum + Number(d.amount ?? 0), 0),
    [donations],
  );

  const pendingCount = donations.filter((d) => d.status === 'pending').length;

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>Jejak Kebaikan</p>
          <h1 className={styles.title}>Riwayat Donasi</h1>
          <div className={styles.accentBar} />
        </div>

        {loading && <RiwayatDonasiSkeleton />}

        {!loading && error && (
          <div className={styles.authNotice} role="alert">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <div className={styles.summaryCard}>
              <p className={styles.summaryLabel}>Total Donasi Terverifikasi</p>
              <p className={styles.summaryValue}>{formatRupiah(verifiedTotal)}</p>
              {pendingCount > 0 && (
                <p className={styles.summaryHint}>
                  {pendingCount} donasi masih menunggu verifikasi admin dan belum dihitung di sini.
                </p>
              )}
            </div>

            <div className={styles.tabs}>
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className={styles.emptyState}>
                <p style={{ fontSize: '2.5rem', marginBottom: 12 }}>💸</p>
                <p style={{ fontWeight: 600, marginBottom: 6 }}>
                  {activeTab === 'semua' ? 'Belum ada donasi' : 'Tidak ada donasi dengan status ini'}
                </p>
                {activeTab === 'semua' && (
                  <>
                    <p style={{ fontSize: '0.85rem', marginBottom: 20 }}>
                      Mulai berdonasi dan tinggalkan jejak kebaikan!
                    </p>
                    <Link to="/projects" className={styles.linkDonasi}>
                      Lihat Charity
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className={styles.list}>
                {filtered.map((d) => (
                  <div key={d.id} className={styles.donationItem}>
                    <div className={styles.iconWrap}>
                      <HeartIcon />
                    </div>
                    <div className={styles.info}>
                      <p className={styles.projectTitle}>
                        {d.project?.id ? (
                          <Link to={`/projects/${d.project.id}`}>{d.project.title}</Link>
                        ) : (
                          (d.project?.title ?? 'Charity tidak diketahui')
                        )}
                      </p>
                      <p className={styles.date}>{formatDate(d.created_at)}</p>
                    </div>
                    <div className={styles.right}>
                      <span className={styles.amount}>{formatRupiah(d.amount)}</span>
                      <StatusBadge status={d.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
