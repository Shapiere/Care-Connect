import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DonationModal from '../components/DonationModal';
import { CategoryImageFallback } from '../components/ProjectCard';
import { Skeleton, SkeletonGroup, SkeletonText } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { categoryLabel, categoryStyle } from '../lib/categories';
import { daysUntil, formatDate, formatRupiah, progressPercent } from '../lib/format';
import styles from './ProjectDetail.module.css';

const SKELETON_STATS = [0, 1, 2];
const SKELETON_DONORS = [0, 1];

function ProjectDetailSkeleton() {
  return (
    <SkeletonGroup className={styles.page} label="Memuat charity...">
      <div className={styles.masthead}>
        <div className={styles.visualPanel}>
          <Skeleton width="100%" height="100%" radius="0" className={styles.skeletonVisual} />
        </div>

        <div className={styles.mastheadContent}>
          <div className={styles.contextRail}>
            <Skeleton width={112} height={12} />
            <Skeleton width={76} height={12} />
          </div>
          <div className={styles.meta}>
            <Skeleton width={104} height={27} radius="0" />
          </div>
          <div className={styles.skeletonTitle}>
            <Skeleton height={44} width="88%" />
            <Skeleton height={44} width="64%" />
          </div>
          <Skeleton width={180} height={12} className={styles.skeletonOwner} />

          <div className={styles.progressSection}>
            <div className={styles.skeletonProgressLabel}>
              <Skeleton width={168} height={14} />
              <Skeleton width={38} height={14} />
            </div>
            <Skeleton height={5} radius="0" />
            <div className={styles.statsGrid}>
              {SKELETON_STATS.map((key) => (
                <div key={key} className={styles.skeletonStat}>
                  <Skeleton width="72%" height={24} />
                  <Skeleton width="82%" height={11} />
                </div>
              ))}
            </div>
          </div>

          <div className={styles.actions}>
            <Skeleton height={50} radius="0" />
            <Skeleton height={50} radius="0" />
          </div>
        </div>
      </div>

      <div className={styles.inner}>
        <section className={styles.storySection}>
          <div className={styles.storyIntro}>
            <Skeleton width={110} height={12} />
            <Skeleton width={174} height={30} className={styles.skeletonStoryTitle} />
          </div>
          <SkeletonText lines={3} height={17} gap={12} />
        </section>

        <section className={styles.donorSection}>
          <div className={styles.donorHeader}>
            <div>
              <Skeleton width={146} height={11} />
              <Skeleton width={172} height={28} className={styles.skeletonDonorTitle} />
            </div>
            <Skeleton width={82} height={12} />
          </div>
          <ul className={styles.donorList}>
            {SKELETON_DONORS.map((key) => (
              <li key={key} className={styles.donorItem}>
                <Skeleton width={18} height={11} radius="0" className={styles.donorIndex} />
                <div className={styles.skeletonDonorInfo}>
                  <Skeleton width="34%" height={18} />
                  <Skeleton width={92} height={12} />
                </div>
                <Skeleton width="64%" height={14} className={styles.donorMessage} />
                <Skeleton width={88} height={14} className={styles.donorAmount} />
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
  const [imageFailed, setImageFailed] = useState(false);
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
        setImageFailed(false);
      } catch (requestError) {
        if (requestError.name === 'AbortError') return;
        setError(requestError.status === 404 ? 'Charity tidak ditemukan atau belum tayang.' : requestError.message);
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    window.scrollTo(0, 0);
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
  const imageUrl = imageFailed ? null : projectImageUrl(project.image_url);
  const projectReference = String(project.id).slice(0, 8).toUpperCase();
  const deadlineValue = daysLeft === null ? '—' : isClosed ? 'Berakhir' : `${daysLeft} hari`;
  const deadlineLabel =
    daysLeft === null
      ? 'Tenggat belum tersedia'
      : isClosed
        ? 'Tenggat terlewati'
        : `Sampai ${formatDate(project.deadline)}`;

  const handleVolunteer = () => {
    const targetPath = `/relawan?project_id=${project.id}`;
    navigate(user ? targetPath : `/login?redirect=${encodeURIComponent(targetPath)}`);
  };

  return (
    <div className={styles.page}>
      <section className={styles.masthead} aria-labelledby="campaign-title">
        <div className={styles.visualPanel}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`Foto charity ${project.title}`}
              className={styles.heroImg}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <CategoryImageFallback category={project.category} label={`Ilustrasi charity ${project.title}`} />
          )}
          <div className={styles.visualTransition} aria-hidden="true" />
        </div>

        <div className={styles.mastheadContent}>
          <div className={styles.contextRail}>
            <Link to="/projects">
              <ArrowLeftIcon aria-hidden="true" />
              Semua charity
            </Link>
            <span>CC / {projectReference}</span>
          </div>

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

          <h1 id="campaign-title" className={styles.title}>
            {project.title}
          </h1>
          {project.owner?.name && <p className={styles.owner}>Digalang oleh {project.owner.name}</p>}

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
                <div className={styles.statLabel}>Target donasi</div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statValue}>{donors.length}</div>
                <div className={styles.statLabel}>Donatur terverifikasi</div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statValue}>{deadlineValue}</div>
                <div className={styles.statLabel}>{deadlineLabel}</div>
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
              {isClosed ? 'Penggalangan ditutup' : 'Donasi sekarang'}
            </button>
            <button
              type="button"
              onClick={handleVolunteer}
              className={styles.btnOutline}
              disabled={isClosed || project.status !== 'approved'}
            >
              Jadi relawan
            </button>
          </div>
        </div>
      </section>

      <div className={styles.inner}>
        <section className={styles.storySection} aria-labelledby="campaign-story-title">
          <div className={styles.storyIntro}>
            <p>
              <span>01</span>
              Tentang kegiatan
            </p>
            <h2 id="campaign-story-title">Mengapa bantuan ini dibutuhkan.</h2>
          </div>
          <p className={styles.desc}>{project.description}</p>
        </section>

        <section className={styles.donorSection}>
          <div className={styles.donorHeader}>
            <div>
              <p className={styles.donorEyebrow}>02 / Donatur terverifikasi</p>
              <h2 className={styles.donorTitle}>Donatur terbaru</h2>
            </div>
            <span className={styles.donorCount}>{donors.length} catatan</span>
          </div>
          {donors.length === 0 ? (
            <p className={styles.donorEmpty}>Belum ada donasi terverifikasi. Jadilah yang pertama membantu.</p>
          ) : (
            <>
              <div className={styles.donorListHeader} aria-hidden="true">
                <span>No / Donatur</span>
                <span>Pesan</span>
                <span>Nominal</span>
              </div>
              <ol className={styles.donorList}>
                {donors.map((donor, index) => (
                  <li key={donor.id} className={styles.donorItem}>
                    <span className={styles.donorIndex}>{String(index + 1).padStart(2, '0')}</span>
                    <div className={styles.donorInfo}>
                      <span className={styles.donorName}>{donor.donor_name}</span>
                      <span className={styles.donorDate}>{formatDate(donor.created_at)}</span>
                    </div>
                    <span className={styles.donorMessage}>{donor.message ? `“${donor.message}”` : '—'}</span>
                    <span className={styles.donorAmount}>{formatRupiah(donor.amount)}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>

      {showDonationModal && (
        <DonationModal
          projectId={project.id}
          projectTitle={project.title}
          onClose={() => setShowDonationModal(false)}
          onSuccess={() => load()}
        />
      )}
    </div>
  );
}
