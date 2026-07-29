import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DonationModal from '../components/DonationModal';
import { Skeleton, SkeletonGroup, SkeletonText } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { categoryLabel, categoryStyle } from '../lib/categories';
import { daysUntil, formatDate, formatRupiah, progressPercent } from '../lib/format';
import styles from './ProjectDetail.module.css';

const SKELETON_STATS = [0, 1, 2];
// Charity yang ada punya satu sampai tiga donatur terverifikasi; dua baris
// adalah tebakan yang paling jarang meleset jauh ke salah satu sisi.
const SKELETON_DONORS = [0, 1];

/**
 * Kerangka halaman detail: hero, judul, blok progres, tombol, dan daftar donatur.
 *
 * Semua wadah memakai class halaman ini sendiri supaya padding, border, dan
 * titik responsifnya (statsGrid dan actions yang menumpuk di layar sempit)
 * berlaku sama persis seperti pada versi terisi.
 */
function ProjectDetailSkeleton() {
  return (
    <SkeletonGroup className={styles.page} label="Memuat charity...">
      <div className={styles.heroWrap}>
        <Skeleton height={340} radius="0" />
      </div>

      <div className={styles.inner}>
        <div className={styles.meta}>
          <Skeleton width={104} height={27} radius="var(--radius-full)" />
        </div>

        <div className={styles.skeletonTitle}>
          <Skeleton height={28} width="62%" />
        </div>
        <Skeleton width={212} height={14} className={styles.skeletonOwner} />
        <SkeletonText lines={2} height={20} gap={15} className={styles.skeletonDesc} />

        <div className={styles.progressSection}>
          <div className={styles.skeletonProgressLabel}>
            <Skeleton width={168} height={14} />
            <Skeleton width={38} height={14} />
          </div>
          <Skeleton height={8} radius="var(--radius-full)" />

          <div className={styles.statsGrid}>
            {SKELETON_STATS.map((key) => (
              <div key={key} className={styles.skeletonStat}>
                <Skeleton width={98} height={20} />
                <Skeleton width={112} height={13} />
              </div>
            ))}
          </div>
        </div>

        <div className={styles.actions}>
          <Skeleton height={51} radius="var(--radius-full)" className={styles.skeletonAction} />
          <Skeleton height={51} radius="var(--radius-full)" className={styles.skeletonAction} />
        </div>

        <section className={styles.donorSection}>
          <Skeleton width={172} height={20} className={styles.skeletonDonorTitle} />
          <ul className={styles.donorList}>
            {SKELETON_DONORS.map((key) => (
              <li key={key} className={styles.donorItem}>
                <Skeleton width={40} height={40} radius="var(--radius-full)" />
                <div className={styles.skeletonDonorInfo}>
                  <Skeleton width="34%" height={18} />
                  <Skeleton width={92} height={12} />
                </div>
                <Skeleton width={88} height={14} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </SkeletonGroup>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDonationModal, setShowDonationModal] = useState(false);

  const load = useCallback(
    async (signal) => {
      try {
        const [projectRes, donorsRes] = await Promise.all([
          api.get(`/projects/${id}`, { signal }),
          api.get(`/donations/project?project_id=${id}`, { auth: false, signal }).catch(() => ({ data: [] })),
        ]);
        setProject(projectRes.data);
        setDonors(donorsRes.data ?? []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.status === 404 ? 'Charity tidak ditemukan atau belum tayang.' : err.message);
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  if (loading) return <ProjectDetailSkeleton />;

  if (error) {
    return (
      <div className={styles.error} role="alert">
        <p>{error}</p>
        <div className={styles.errorActions}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setLoading(true);
              setError('');
              load();
            }}
          >
            Coba lagi
          </button>
          <Link to="/projects" className="btn btn-outline">
            Lihat charity lain
          </Link>
        </div>
      </div>
    );
  }

  if (!project) return null;

  const collected = Number(project.current_donation ?? 0);
  const target = Number(project.target_donation ?? 0);
  const percent = progressPercent(collected, target);
  const daysLeft = daysUntil(project.deadline);
  const isClosed = daysLeft !== null && daysLeft < 0;
  const imageUrl = projectImageUrl(project.image_url);

  const handleVolunteer = () => {
    const target = `/relawan?project_id=${project.id}`;
    navigate(user ? target : `/login?redirect=${encodeURIComponent(target)}`);
  };

  return (
    <div className={styles.page}>
      {imageUrl && (
        <div className={styles.heroWrap}>
          <img src={imageUrl} alt={`Foto charity ${project.title}`} className={styles.heroImg} />
        </div>
      )}

      <div className={styles.inner}>
        <div className={styles.meta}>
          <span className={styles.categoryBadge} style={categoryStyle(project.category)}>
            {categoryLabel(project.category)}
          </span>
          {project.status !== 'approved' && (
            <span className={styles.draftBadge}>
              {project.status === 'pending' ? 'Menunggu review admin' : 'Ditolak admin'}
            </span>
          )}
        </div>

        <h1 className={styles.title}>{project.title}</h1>
        {project.owner?.name && <p className={styles.owner}>Digalang oleh {project.owner.name}</p>}
        <p className={styles.desc}>{project.description}</p>

        <div className={styles.progressSection}>
          <div className={styles.progressLabel}>
            <span>
              <strong>{formatRupiah(collected)}</strong> terkumpul
            </span>
            <span>{percent}%</span>
          </div>
          <div
            className={styles.progressBar}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres donasi ${project.title}`}
          >
            <div className={styles.progressFill} style={{ width: `${percent}%` }} />
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statItem}>
              <div className={styles.statValue}>{formatRupiah(target)}</div>
              <div className={styles.statLabel}>Target Donasi</div>
            </div>
            <div className={styles.statItem}>
              <div className={styles.statValue}>{donors.length}</div>
              <div className={styles.statLabel}>Donatur Terverifikasi</div>
            </div>
            <div className={styles.statItem}>
              <div className={styles.statValue}>{isClosed ? 'Berakhir' : `${daysLeft} hari`}</div>
              <div className={styles.statLabel}>
                {isClosed ? 'Tenggat terlewati' : `Sampai ${formatDate(project.deadline)}`}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => setShowDonationModal(true)}
            disabled={isClosed || project.status !== 'approved'}
          >
            {isClosed ? 'Penggalangan Ditutup' : 'Donasi Sekarang'}
          </button>
          <button
            type="button"
            onClick={handleVolunteer}
            className={styles.btnOutline}
            disabled={isClosed || project.status !== 'approved'}
          >
            Jadi Relawan
          </button>
        </div>

        <section className={styles.donorSection}>
          <h2 className={styles.donorTitle}>Donatur Terbaru</h2>
          {donors.length === 0 ? (
            <p className={styles.donorEmpty}>Belum ada donasi terverifikasi. Jadilah yang pertama membantu.</p>
          ) : (
            <ul className={styles.donorList}>
              {donors.map((d) => (
                <li key={d.id} className={styles.donorItem}>
                  <div className={styles.donorAvatar} aria-hidden="true">
                    {d.donor_name.charAt(0).toUpperCase()}
                  </div>
                  <div className={styles.donorInfo}>
                    <span className={styles.donorName}>{d.donor_name}</span>
                    {d.message && <span className={styles.donorMessage}>“{d.message}”</span>}
                    <span className={styles.donorDate}>{formatDate(d.created_at)}</span>
                  </div>
                  <span className={styles.donorAmount}>{formatRupiah(d.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {showDonationModal && (
          <DonationModal
            projectId={project.id}
            projectTitle={project.title}
            onClose={() => setShowDonationModal(false)}
            onSuccess={() => load()}
          />
        )}
      </div>
    </div>
  );
}
