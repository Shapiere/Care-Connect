import { PlusIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import CreateCharityModal from '../components/CreateCharityModal';
import { Skeleton, SkeletonGroup, SkeletonTableRow } from '../components/Skeleton';
import { api } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { formatDate, formatRupiah, progressPercent } from '../lib/format';
import styles from './MyProjects.module.css';

/**
 * Dasbor pemilik galang dana.
 *
 * Sebelumnya endpoint ubah/hapus project hanya bisa diakses admin, sehingga
 * pengguna yang mengajukan galang dana tidak punya cara apa pun untuk mengelola
 * pengajuannya — termasuk memperbaiki pengajuan yang ditolak.
 */
const STATUS_META = {
  approved: { label: 'Tayang', className: 'badgeApproved' },
  pending: { label: 'Menunggu review', className: 'badgePending' },
  rejected: { label: 'Ditolak', className: 'badgeRejected' },
};

// Jumlah galang dana per pengguna biasanya sedikit; tiga kartu sudah cukup
// mengisi ruang tanpa menjanjikan daftar yang lebih panjang dari kenyataan.
const SKELETON_CARDS = [0, 1, 2];

/**
 * Kerangka daftar galang dana.
 *
 * Sengaja memakai class kartu milik halaman ini, bukan class sendiri, supaya
 * padding, border, dan jarak antarkartunya identik dengan versi terisi.
 */
function MyProjectsSkeleton() {
  return (
    <SkeletonGroup className={styles.list} label="Memuat galang dana...">
      {SKELETON_CARDS.map((key) => (
        <article key={key} className={styles.card}>
          <div className={styles.cardTop}>
            <div className={styles.cardHeading}>
              <Skeleton width="52%" height={19} className={styles.skeletonTitle} />
              <div className={styles.cardMeta}>
                <Skeleton width={92} height={22} radius="var(--radius-full)" />
                <Skeleton width={74} height={14} />
                <Skeleton width={128} height={14} />
              </div>
            </div>
            <div className={styles.cardActions}>
              <Skeleton width={62} height={34} />
              <Skeleton width={70} height={34} />
            </div>
          </div>

          <div className={`${styles.progressRow} ${styles.skeletonRow}`}>
            <Skeleton height={8} radius="var(--radius-full)" className={styles.skeletonProgressBar} />
            <Skeleton width={196} height={14} />
          </div>

          <SkeletonTableRow widths={[148, 168]} className={`${styles.statsRow} ${styles.skeletonRow}`} />
        </article>
      ))}
    </SkeletonGroup>
  );
}

export default function MyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (signal) => {
    try {
      const { data } = await api.get('/projects/mine', { signal });
      setProjects(data ?? []);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/projects/${toDelete.id}`);
      setToDelete(null);
      setFlash('Galang dana berhasil dihapus.');
      await load();
    } catch (err) {
      setError(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={`container ${styles.headerRail}`}>
          <span>Workspace / Galang dana</span>
          <span>{loading ? 'Memuat rekaman' : `${projects.length} pengajuan`}</span>
        </div>
        <div className={`container ${styles.header}`}>
          <div>
            <p className={styles.eyebrow}>Dasbor pemilik kegiatan</p>
            <h1 className={styles.title}>
              Galang Dana <em>Saya</em>
            </h1>
            <p className={styles.subtitle}>Kelola pengajuan, baca status review, dan pantau dana terverifikasi.</p>
          </div>
          <button type="button" className={styles.createButton} onClick={() => setShowCreate(true)}>
            <PlusIcon aria-hidden="true" />
            Galang dana baru
          </button>
        </div>
      </header>

      <main className={`container ${styles.content}`}>
        {flash && (
          <div className={styles.flash} role="status">
            {flash}
          </div>
        )}
        {error && (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <MyProjectsSkeleton />
        ) : projects.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>Kamu belum punya galang dana</p>
            <p className={styles.emptyDesc}>
              Punya kegiatan sosial yang butuh dukungan? Ajukan galang dana dan tim kami akan meninjaunya.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
              Buat Galang Dana Pertama
            </button>
          </div>
        ) : (
          <div className={styles.list}>
            {projects.map((project, index) => {
              const meta = STATUS_META[project.status] ?? STATUS_META.pending;
              const percent = progressPercent(project.current_donation, project.target_donation);
              const locked = project.status === 'approved';

              return (
                <article key={project.id} className={styles.card}>
                  <div className={styles.cardTop}>
                    <div className={styles.cardHeading}>
                      <span className={styles.recordLabel}>{String(index + 1).padStart(2, '0')} / Pengajuan</span>
                      <h2 className={styles.cardTitle}>
                        <Link to={`/projects/${project.id}`}>{project.title}</Link>
                      </h2>
                      <div className={styles.cardMeta}>
                        <span className={`${styles.badge} ${styles[meta.className]}`}>{meta.label}</span>
                        <span className={styles.metaText}>{categoryLabel(project.category)}</span>
                        <span className={styles.metaText}>Tenggat {formatDate(project.deadline)}</span>
                      </div>
                    </div>
                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => setEditing(project)}
                        disabled={locked}
                        title={locked ? 'Galang dana yang sudah tayang tidak bisa diubah' : 'Ubah pengajuan'}
                      >
                        Edit
                      </button>
                      <button type="button" className={styles.btnDanger} onClick={() => setToDelete(project)}>
                        Hapus
                      </button>
                    </div>
                  </div>

                  {project.status === 'rejected' && project.rejection_reason && (
                    <p className={styles.rejection}>
                      <strong>Alasan penolakan:</strong> {project.rejection_reason}
                      <br />
                      Perbaiki pengajuanmu lalu simpan — otomatis masuk antrean review lagi.
                    </p>
                  )}

                  <div className={styles.progressRow}>
                    <div className={styles.progressBar}>
                      <div className={styles.progressFill} style={{ width: `${percent}%` }} />
                    </div>
                    <span className={styles.progressText}>
                      {formatRupiah(project.current_donation)} / {formatRupiah(project.target_donation)} ({percent}%)
                    </span>
                  </div>

                  <div className={styles.statsRow}>
                    <span>{project._count?.donations ?? 0} donasi terverifikasi</span>
                    <span>{project._count?.volunteers ?? 0} pendaftar relawan</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {(showCreate || editing) && (
        <CreateCharityModal
          editData={editing}
          onClose={() => {
            setShowCreate(false);
            setEditing(null);
          }}
          onSuccess={() => {
            setFlash(editing ? 'Perubahan tersimpan.' : 'Galang dana dibuat dan sedang menunggu review admin.');
            setShowCreate(false);
            setEditing(null);
            load();
          }}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Hapus galang dana?"
        message={`"${toDelete?.title}" akan dihapus permanen. Galang dana yang sudah menerima donasi terverifikasi tidak bisa dihapus.`}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        isLoading={deleting}
      />
    </div>
  );
}
