import { ArrowRightIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import ProofViewer from '../components/ProofViewer';
import useModalBehavior from '../hooks/useModalBehavior';
import { api } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { formatDate, formatNumber, formatRupiah } from '../lib/format';
import styles from './AdminPage.module.css';

const TABS = [
  { key: 'statistik', label: 'Statistik' },
  { key: 'project', label: 'Kelola Project' },
  { key: 'donasi', label: 'Kelola Donasi' },
  { key: 'relawan', label: 'Kelola Relawan' },
];

const PAGE_SIZE = 20;

const PROJECT_STATUS_FILTERS = [
  { value: '', label: 'Semua status' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const DONATION_STATUS_FILTERS = [
  { value: '', label: 'Semua status' },
  { value: 'pending', label: 'Pending' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
];

const VOLUNTEER_STATUS_FILTERS = [
  { value: '', label: 'Semua status' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
];

/** Hook kecil untuk pola "muat data, tampilkan loading, tangkap error". */
function useResource(path) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(
    async (signal) => {
      setError('');
      try {
        const result = await api.get(path, { signal });
        setData(result.data);
        setMeta(result.meta ?? null);
      } catch (err) {
        // Request yang dibatalkan belum menghasilkan apa pun: `loading` sengaja
        // dibiarkan menyala supaya request penggantinya yang mengakhirinya.
        // Tanpa ini, mount ganda StrictMode mematikan loading padahal data masih null.
        if (err.name === 'AbortError') return;
        setError(err.message);
      }

      setLoading(false);
    },
    [path],
  );

  useEffect(() => {
    // Berpindah halaman dengan cepat bisa membuat response lama tiba belakangan;
    // request sebelumnya dibatalkan agar tabel tidak menampilkan data usang.
    const controller = new AbortController();
    reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  return { data, meta, loading, error, setError, reload };
}

/**
 * Varian berpaginasi: nomor halaman ikut dirakit ke dalam path sehingga
 * `useResource` otomatis memuat ulang begitu halaman atau filternya berubah.
 */
function usePaginatedResource(basePath, extraQuery = '') {
  const [page, setPage] = useState(1);
  const resource = useResource(`${basePath}?page=${page}&limit=${PAGE_SIZE}${extraQuery}`);
  const totalPages = resource.meta?.totalPages;

  // Halaman terakhir bisa menjadi kosong setelah barisnya dihapus atau disaring —
  // mundur otomatis supaya admin tidak terdampar di tabel kosong.
  useEffect(() => {
    if (totalPages && page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  return { ...resource, page, setPage };
}

/** Kontrol paginasi tabel. Gaya dan penamaannya mengikuti halaman Charity publik. */
function Pagination({ meta, setPage }) {
  if (!meta) return null;

  return (
    <nav className={styles.pagination} aria-label="Navigasi halaman">
      <button
        type="button"
        className={styles.pageBtn}
        onClick={() => setPage((p) => Math.max(1, p - 1))}
        disabled={meta.page <= 1}
      >
        ← Sebelumnya
      </button>
      <span className={styles.pageInfo}>
        Halaman {meta.page} dari {meta.totalPages} &middot; {formatNumber(meta.total)} data
      </span>
      <button
        type="button"
        className={styles.pageBtn}
        onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
        disabled={meta.page >= meta.totalPages}
      >
        Berikutnya →
      </button>
    </nav>
  );
}

function StatusFilter({ id, value, options, onChange }) {
  return (
    <div className={styles.tableToolbar}>
      <label className={styles.filterLabel} htmlFor={id}>
        Saring status
      </label>
      <select id={id} className={styles.statusSelect} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((filter) => (
          <option key={filter.value} value={filter.value}>
            {filter.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function StatCard({ label, value, hint, wide = false }) {
  return (
    <div className={`${styles.statCard} ${wide ? styles.statCardWide : ''}`}>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
      {hint && <div className={styles.statHint}>{hint}</div>}
    </div>
  );
}

function TabStatistik({ onSelectTab }) {
  const { data: stats, loading, error } = useResource('/admin/stats');

  if (loading) return <div className={styles.loading}>Memuat statistik...</div>;
  if (error) return <div className={styles.alertError}>{error}</div>;

  const reviewQueues = [
    {
      index: '01',
      tab: 'project',
      label: 'Pengajuan charity',
      count: stats.pendingProjects,
      description: 'Tinjau kelayakan dan detail kegiatan.',
    },
    {
      index: '02',
      tab: 'donasi',
      label: 'Verifikasi donasi',
      count: stats.pendingDonations,
      description: 'Periksa nominal dan bukti transfer.',
    },
    {
      index: '03',
      tab: 'relawan',
      label: 'Pendaftar relawan',
      count: stats.pendingVolunteers,
      description: 'Putuskan status pendaftaran relawan.',
    },
  ];

  return (
    <>
      <section aria-labelledby="admin-summary-title">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionEyebrow}>Snapshot / saat ini</p>
            <h2 id="admin-summary-title">Ringkasan operasional</h2>
          </div>
          <p>Data terverifikasi dan aktivitas yang tercatat di seluruh platform.</p>
        </div>

        <div className={styles.statsGrid}>
          {/* Nominal rupiah paling panjang di antara kelima kartu, jadi diberi dua kolom. */}
          <StatCard
            wide
            label="Dana terverifikasi"
            value={formatRupiah(stats.totalFunds)}
            hint="Hanya donasi yang telah diverifikasi"
          />
          <StatCard
            label="Total donasi"
            value={formatNumber(stats.totalDonations)}
            hint={`${stats.pendingDonations} menunggu verifikasi`}
          />
          <StatCard
            label="Total charity"
            value={formatNumber(stats.totalProjects)}
            hint={`${stats.pendingProjects} menunggu review`}
          />
          <StatCard
            label="Pendaftar relawan"
            value={formatNumber(stats.totalVolunteers)}
            hint={`${stats.pendingVolunteers} menunggu review`}
          />
          <StatCard label="Pengguna terdaftar" value={formatNumber(stats.totalUsers)} />
        </div>
      </section>

      <section className={styles.reviewSection} aria-labelledby="admin-review-title">
        <div className={styles.reviewHeader}>
          <div>
            <p className={styles.sectionEyebrow}>Antrean / keputusan</p>
            <h2 id="admin-review-title">Perlu ditindaklanjuti</h2>
          </div>
          <p>Pilih antrean untuk langsung membuka ruang kerja terkait.</p>
        </div>

        <div className={styles.reviewList}>
          {reviewQueues.map((queue) => (
            <button
              key={queue.tab}
              type="button"
              className={styles.reviewItem}
              onClick={() => onSelectTab(queue.tab)}
              aria-label={`Buka ${queue.label}: ${queue.count} menunggu review`}
            >
              <span className={styles.reviewIndex}>{queue.index}</span>
              <span className={styles.reviewCopy}>
                <strong>{queue.label}</strong>
                <small>{queue.description}</small>
              </span>
              <span className={styles.reviewStatus}>
                <strong>{formatNumber(queue.count)}</strong>
                <small>{queue.count === 0 ? 'Antrean bersih' : 'Menunggu review'}</small>
              </span>
              <ArrowRightIcon className={styles.reviewArrow} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

/** Dialog alasan penolakan — backend mewajibkannya saat status = rejected. */
function RejectReasonModal({ project, onCancel, onSubmit }) {
  const { ref, onOverlayClick } = useModalBehavior(onCancel);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    await onSubmit(reason);
    setSaving(false);
  };

  return (
    <div className={styles.modalOverlay} onClick={onOverlayClick}>
      <form className={styles.modalBox} ref={ref} onSubmit={handleSubmit}>
        <h3 className={styles.modalTitle}>Tolak &ldquo;{project.title}&rdquo;</h3>
        <p className={styles.modalDesc}>Alasan ini dikirim sebagai notifikasi ke pemilik galang dana.</p>
        <textarea
          className={styles.modalTextarea}
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Contoh: Deskripsi kurang rinci dan belum menjelaskan penggunaan dana."
          minLength={5}
          required
        />
        <div className={styles.modalActions}>
          <button type="button" className={styles.btnSecondary} onClick={onCancel} disabled={saving}>
            Batal
          </button>
          <button type="submit" className={styles.btnDanger} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Tolak Pengajuan'}
          </button>
        </div>
      </form>
    </div>
  );
}

function TabProject() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const {
    data: projects,
    meta,
    setPage,
    loading,
    error,
    setError,
    reload,
  } = usePaginatedResource('/admin/projects', statusFilter ? `&status=${statusFilter}` : '');
  const [updatingId, setUpdatingId] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const changeStatus = async (project, status, rejection_reason) => {
    if (status === 'rejected' && !rejection_reason) {
      setRejecting(project);
      return;
    }

    setUpdatingId(project.id);
    setError('');
    try {
      await api.put(`/admin/projects/${project.id}/status`, { status, rejection_reason });
      setRejecting(null);
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/admin/projects/${toDelete.id}`);
      setToDelete(null);
      await reload();
    } catch (err) {
      setError(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const badgeClass = (status) =>
    status === 'approved' ? styles.badgeApproved : status === 'rejected' ? styles.badgeRejected : styles.badgePending;

  if (loading) return <div className={styles.loading}>Memuat data...</div>;

  return (
    <div className={styles.panel}>
      {error && <div className={styles.alertError}>{error}</div>}
      <StatusFilter
        id="project-status-filter"
        value={statusFilter}
        options={PROJECT_STATUS_FILTERS}
        onChange={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
      />
      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${styles.tableWide}`}>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Pengaju</th>
              <th>Kategori</th>
              <th>Target</th>
              <th>Terkumpul</th>
              <th>Tenggat</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.emptyRow}>
                  {statusFilter ? 'Tidak ada project dengan status ini.' : 'Belum ada project.'}
                </td>
              </tr>
            ) : (
              projects.map((p) => (
                <tr key={p.id}>
                  <td>{p.title}</td>
                  <td>{p.owner?.name ?? '-'}</td>
                  <td>{categoryLabel(p.category)}</td>
                  <td>{formatRupiah(p.target_donation)}</td>
                  <td>
                    {formatRupiah(p.current_donation)}
                    <div className={styles.subText}>{p._count?.donations ?? 0} donasi</div>
                  </td>
                  <td>{formatDate(p.deadline)}</td>
                  <td>
                    <span className={`${styles.badge} ${badgeClass(p.status)}`}>{p.status}</span>
                  </td>
                  <td className={styles.actionCell}>
                    <select
                      className={styles.statusSelect}
                      value={p.status}
                      disabled={updatingId === p.id}
                      onChange={(event) => changeStatus(p, event.target.value)}
                      aria-label={`Ubah status ${p.title}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <button type="button" className={styles.btnDanger} onClick={() => setToDelete(p)}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination meta={meta} setPage={setPage} />

      {rejecting && (
        <RejectReasonModal
          project={rejecting}
          onCancel={() => setRejecting(null)}
          onSubmit={(reason) => changeStatus(rejecting, 'rejected', reason)}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Konfirmasi hapus"
        message={`Hapus project "${toDelete?.title}"? Project yang sudah menerima donasi terverifikasi akan ditolak sistem.`}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        isLoading={deleting}
      />
    </div>
  );
}

function TabDonasi() {
  // Antrean `pending` adalah pekerjaan utama admin, jadi statusnya bisa disaring
  // di server — bukan dengan mencari manual di antara donasi yang sudah selesai.
  const [statusFilter, setStatusFilter] = useState('pending');
  const {
    data: donations,
    meta,
    setPage,
    loading,
    error,
    setError,
    reload,
  } = usePaginatedResource('/admin/donations', statusFilter ? `&status=${statusFilter}` : '');
  const [updatingId, setUpdatingId] = useState(null);
  const [viewingProof, setViewingProof] = useState(null);

  const changeStatus = async (id, status) => {
    setUpdatingId(id);
    setError('');
    try {
      await api.patch(`/admin/donations/${id}/status`, { status });
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <div className={styles.loading}>Memuat data...</div>;

  return (
    <div className={styles.panel}>
      {error && <div className={styles.alertError}>{error}</div>}

      <StatusFilter
        id="donation-status-filter"
        value={statusFilter}
        options={DONATION_STATUS_FILTERS}
        onChange={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
      />

      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${styles.tableWide}`}>
          <thead>
            <tr>
              <th>Donatur</th>
              <th>Charity</th>
              <th>Jumlah</th>
              <th>Pesan</th>
              <th>Bukti</th>
              <th>Tanggal</th>
              <th>Diverifikasi</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {donations.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.emptyRow}>
                  {statusFilter ? 'Tidak ada donasi dengan status ini.' : 'Belum ada donasi.'}
                </td>
              </tr>
            ) : (
              donations.map((d) => {
                const donorName = d.user?.name ?? d.guest_name ?? 'Donatur tamu';
                return (
                  <tr key={d.id}>
                    <td>
                      <div>{donorName}</div>
                      {!d.user && <div className={styles.subText}>{d.guest_phone ?? d.guest_email}</div>}
                    </td>
                    <td>{d.project?.title ?? '-'}</td>
                    <td>{formatRupiah(d.amount)}</td>
                    <td className={styles.msgCell}>
                      {d.message ? <span title={d.message}>{d.message}</span> : <span className={styles.muted}>-</span>}
                    </td>
                    <td>
                      {d.proof_image ? (
                        <button
                          type="button"
                          className={styles.proofLink}
                          onClick={() => setViewingProof({ filename: d.proof_image, donorName })}
                        >
                          Lihat bukti
                        </button>
                      ) : (
                        <span className={styles.muted}>-</span>
                      )}
                    </td>
                    <td>{formatDate(d.created_at)}</td>
                    <td>
                      {d.verified_by ? (
                        <>
                          <div>{d.verified_by.name}</div>
                          <div className={styles.subText}>{formatDate(d.verified_at)}</div>
                        </>
                      ) : (
                        <span className={styles.muted}>-</span>
                      )}
                    </td>
                    <td>
                      <select
                        className={styles.statusSelect}
                        value={d.status}
                        disabled={updatingId === d.id}
                        onChange={(event) => changeStatus(d.id, event.target.value)}
                        aria-label={`Ubah status donasi ${donorName}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="success">Success</option>
                        <option value="failed">Failed</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination meta={meta} setPage={setPage} />

      {viewingProof && (
        <ProofViewer
          filename={viewingProof.filename}
          donorName={viewingProof.donorName}
          onClose={() => setViewingProof(null)}
        />
      )}
    </div>
  );
}

function VolunteerDetailModal({ volunteer, onClose }) {
  const { ref, onOverlayClick } = useModalBehavior(onClose);

  return (
    <div className={styles.modalOverlay} onClick={onOverlayClick}>
      <div className={styles.modalBox} ref={ref} role="dialog" aria-modal="true" aria-label="Detail relawan">
        <h3 className={styles.modalTitle}>Detail Relawan</h3>
        <dl className={styles.detailList}>
          <dt>Nama</dt>
          <dd>{volunteer.user?.name ?? '-'}</dd>
          <dt>Email</dt>
          <dd>{volunteer.user?.email ?? '-'}</dd>
          <dt>Nomor WhatsApp</dt>
          <dd>{volunteer.phone ?? '-'}</dd>
          <dt>Charity</dt>
          <dd>{volunteer.project?.title ?? '-'}</dd>
          <dt>Alasan bergabung</dt>
          <dd className={styles.detailReason}>{volunteer.reason ?? 'Tidak diisi.'}</dd>
        </dl>
        <div className={styles.modalActions}>
          <button type="button" className={styles.btnSecondary} onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function TabRelawan() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const {
    data: volunteers,
    meta,
    setPage,
    loading,
    error,
    setError,
    reload,
  } = usePaginatedResource('/admin/volunteers', statusFilter ? `&status=${statusFilter}` : '');
  const [updatingId, setUpdatingId] = useState(null);
  const [selected, setSelected] = useState(null);

  const changeStatus = async (id, status) => {
    setUpdatingId(id);
    setError('');
    try {
      await api.patch(`/admin/volunteers/${id}/status`, { status });
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const badgeClass = (status) =>
    status === 'accepted' ? styles.badgeApproved : status === 'rejected' ? styles.badgeRejected : styles.badgePending;

  if (loading) return <div className={styles.loading}>Memuat data...</div>;

  return (
    <div className={styles.panel}>
      {error && <div className={styles.alertError}>{error}</div>}
      <StatusFilter
        id="volunteer-status-filter"
        value={statusFilter}
        options={VOLUNTEER_STATUS_FILTERS}
        onChange={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
      />
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Relawan</th>
              <th>Charity</th>
              <th>Tanggal Daftar</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {volunteers.length === 0 ? (
              <tr>
                <td colSpan={5} className={styles.emptyRow}>
                  {statusFilter ? 'Tidak ada relawan dengan status ini.' : 'Belum ada pendaftar relawan.'}
                </td>
              </tr>
            ) : (
              volunteers.map((v) => (
                <tr key={v.id}>
                  <td>{v.user?.name ?? '-'}</td>
                  <td>{v.project?.title ?? '-'}</td>
                  <td>{formatDate(v.joined_at)}</td>
                  <td>
                    <span className={`${styles.badge} ${badgeClass(v.status)}`}>{v.status}</span>
                  </td>
                  <td className={styles.actionCell}>
                    <button type="button" className={styles.btnSecondary} onClick={() => setSelected(v)}>
                      Detail
                    </button>
                    <select
                      className={styles.statusSelect}
                      value={v.status}
                      disabled={updatingId === v.id}
                      onChange={(event) => changeStatus(v.id, event.target.value)}
                      aria-label={`Ubah status relawan ${v.user?.name ?? ''}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination meta={meta} setPage={setPage} />

      {selected && <VolunteerDetailModal volunteer={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('statistik');

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={`container ${styles.headerRail}`}>
          <div>
            <Link to="/">Beranda</Link>
            <span aria-hidden="true">/</span>
            <span>Admin</span>
          </div>
          <span>Restricted workspace</span>
        </div>
        <div className={`container ${styles.headerInner}`}>
          <div>
            <p className={styles.headerEyebrow}>Review &amp; verification</p>
            <h1>
              Admin <em>Panel</em>
            </h1>
            <p>Tinjau pengajuan, verifikasi donasi, dan kelola status relawan dari satu ruang kerja.</p>
          </div>
          <div className={styles.headerStamp} aria-hidden="true">
            <ShieldCheckIcon />
            <span>ACC / 01</span>
          </div>
        </div>
      </header>

      <div className="container">
        <div className={styles.tabs} role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className={styles.tabContent}>
          {activeTab === 'statistik' && <TabStatistik onSelectTab={setActiveTab} />}
          {activeTab === 'project' && <TabProject />}
          {activeTab === 'donasi' && <TabDonasi />}
          {activeTab === 'relawan' && <TabRelawan />}
        </div>
      </div>
    </div>
  );
}
