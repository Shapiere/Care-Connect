import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton, SkeletonGroup } from '../components/Skeleton';
import { api } from '../lib/api';
import { formatDate, formatRupiah } from '../lib/format';
import styles from './RiwayatDonasi.module.css';

const TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'success', label: 'Terverifikasi' },
  { key: 'failed', label: 'Ditolak' },
];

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

function RiwayatDonasiSkeleton() {
  return (
    <SkeletonGroup label="Memuat riwayat donasi...">
      <section className={`${styles.summary} ${styles.skeletonSummary}`}>
        <div>
          <Skeleton width={148} height={12} />
          <Skeleton width="68%" height={52} className={styles.skeletonTotal} />
        </div>
        <div className={styles.skeletonMeta}>
          <Skeleton width={88} height={12} />
          <Skeleton width={42} height={30} />
        </div>
      </section>

      <div className={styles.ledgerToolbar}>
        <Skeleton width={168} height={20} />
        <div className={styles.tabs}>
          {TABS.map((tab) => (
            <Skeleton key={tab.key} width={108} height={44} radius="0" />
          ))}
        </div>
      </div>

      <div className={styles.list}>
        {SKELETON_ITEMS.map((key) => (
          <div key={key} className={styles.donationItem}>
            <Skeleton width={24} height={12} />
            <div className={styles.skeletonInfo}>
              <Skeleton width="58%" height={16} />
              <Skeleton width={94} height={11} />
            </div>
            <Skeleton width={96} height={24} radius="0" />
            <Skeleton width={112} height={16} />
          </div>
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
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    setLoading(true);
    setError('');

    api
      .get('/donations', { signal: controller.signal })
      .then(({ data }) => setDonations(data ?? []))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [reloadKey]);

  const filtered = useMemo(
    () => (activeTab === 'semua' ? donations : donations.filter((donation) => donation.status === activeTab)),
    [donations, activeTab],
  );

  const verifiedTotal = useMemo(
    () =>
      donations
        .filter((donation) => donation.status === 'success')
        .reduce((sum, donation) => sum + Number(donation.amount ?? 0), 0),
    [donations],
  );

  const pendingCount = donations.filter((donation) => donation.status === 'pending').length;

  const countForTab = (key) =>
    key === 'semua' ? donations.length : donations.filter((donation) => donation.status === key).length;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={`container ${styles.headerRail}`}>
          <span>Akun / riwayat kontribusi</span>
          <span>Catatan pribadi</span>
        </div>
        <div className={`container ${styles.headerInner}`}>
          <div>
            <p className={styles.eyebrow}>Riwayat donasi</p>
            <h1>
              Kontribusi yang <em>tercatat.</em>
            </h1>
          </div>
          <dl className={styles.headerMetrics} aria-live="polite">
            <div>
              <dt>Total transaksi</dt>
              <dd>{loading || error ? '—' : donations.length}</dd>
            </div>
            <div>
              <dt>Menunggu review</dt>
              <dd>{loading || error ? '—' : pendingCount}</dd>
            </div>
          </dl>
        </div>
      </header>

      <main className={`container ${styles.inner}`}>
        {loading && <RiwayatDonasiSkeleton />}

        {!loading && error && (
          <section className={styles.errorState} role="alert">
            <span>Data tidak tersedia</span>
            <h2>Riwayat donasi belum dapat dimuat.</h2>
            <p>{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
              Muat ulang
            </button>
          </section>
        )}

        {!loading && !error && (
          <>
            <section className={styles.summary} aria-labelledby="verified-total-heading">
              <div className={styles.summaryMain}>
                <p>Ringkasan / terverifikasi</p>
                <h2 id="verified-total-heading">{formatRupiah(verifiedTotal)}</h2>
              </div>
              <dl className={styles.summaryMeta}>
                <div>
                  <dt>Total transaksi</dt>
                  <dd>{donations.length}</dd>
                </div>
                <div>
                  <dt>Menunggu review</dt>
                  <dd>{pendingCount}</dd>
                </div>
              </dl>
              <p className={styles.summaryHint}>
                {pendingCount > 0
                  ? `${pendingCount} donasi menunggu verifikasi dan belum masuk ke total.`
                  : 'Semua transaksi saat ini telah selesai ditinjau.'}
              </p>
            </section>

            <div className={styles.ledgerToolbar}>
              <div>
                <p className={styles.ledgerEyebrow}>Ledger kontribusi</p>
                <h2>Catatan transaksi</h2>
              </div>
              <div className={styles.tabs} role="tablist" aria-label="Filter status donasi">
                {TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.key}
                    className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    <span aria-label={`${countForTab(tab.key)} transaksi`}>{countForTab(tab.key)}</span>
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <section className={styles.emptyState}>
                <span>00 / 00</span>
                <h2>{activeTab === 'semua' ? 'Belum ada catatan donasi.' : 'Tidak ada transaksi pada status ini.'}</h2>
                <p>
                  {activeTab === 'semua'
                    ? 'Pilih kegiatan yang ingin kamu dukung untuk memulai catatan kontribusi.'
                    : 'Pilih filter lain untuk melihat transaksi yang tersedia.'}
                </p>
                {activeTab === 'semua' && (
                  <Link to="/projects" className={styles.linkDonasi}>
                    Jelajahi charity
                  </Link>
                )}
              </section>
            ) : (
              <section className={styles.ledger} aria-label="Daftar transaksi donasi">
                <div className={styles.listHeader} aria-hidden="true">
                  <span>No / Charity</span>
                  <span>Status</span>
                  <span>Nominal</span>
                </div>
                <ol className={styles.list}>
                  {filtered.map((donation, index) => (
                    <li key={donation.id} className={styles.donationItem}>
                      <span className={styles.rowIndex}>{String(index + 1).padStart(2, '0')}</span>
                      <div className={styles.info}>
                        <p className={styles.projectTitle}>
                          {donation.project?.id ? (
                            <Link to={`/projects/${donation.project.id}`}>{donation.project.title}</Link>
                          ) : (
                            (donation.project?.title ?? 'Charity tidak diketahui')
                          )}
                        </p>
                        <p className={styles.date}>{formatDate(donation.created_at)}</p>
                      </div>
                      <StatusBadge status={donation.status} />
                      <span className={styles.amount}>{formatRupiah(donation.amount)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
