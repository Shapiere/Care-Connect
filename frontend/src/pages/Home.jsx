import { ArrowRightIcon, ArrowUpRightIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CreateCharityModal from '../components/CreateCharityModal';
import ProjectCard from '../components/ProjectCard';
import { Skeleton, SkeletonGroup, SkeletonProjectCard } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { formatNumber, formatRupiahShort, progressPercent } from '../lib/format';
import styles from './Home.module.css';

const IMPACT_ITEMS = [
  { key: 'totalDonors', label: 'Donatur terverifikasi', note: 'Kontributor yang telah tercatat', format: formatNumber },
  {
    key: 'activeProjects',
    label: 'Charity tayang',
    note: 'Kegiatan yang terbuka untuk dukungan',
    format: formatNumber,
  },
  { key: 'totalVolunteers', label: 'Relawan diterima', note: 'Orang yang bergabung di lapangan', format: formatNumber },
  { key: 'totalFunds', label: 'Dana tersalurkan', note: 'Donasi yang telah diverifikasi', format: formatRupiahShort },
];

const TRUST_POINTS = ['Pengajuan ditinjau admin', 'Donasi diverifikasi manual', 'Progres dapat dipantau'];

function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState('');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [failedHeroImages, setFailedHeroImages] = useState(() => new Set());
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setProjectsLoading(true);
    setProjectsError('');
    setStatsLoading(true);
    setStatsError('');

    api
      .get('/projects?limit=3', { auth: false, signal: controller.signal })
      .then(({ data }) => {
        if (active) setProjects(data ?? []);
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        setProjects([]);
        setProjectsError('Charity belum dapat dimuat. Periksa koneksi lalu coba lagi.');
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    api
      .get('/stats', { auth: false, signal: controller.signal })
      .then(({ data }) => {
        if (active) setStats(data);
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return;
        setStats(null);
        setStatsError('Ringkasan dampak belum dapat dimuat.');
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const handleGalangDana = () => {
    if (user) setShowCreateModal(true);
    else navigate('/login?redirect=%2Fgalang-dana-saya');
  };

  const rankedProjects = projects.slice(0, 3).map((project) => ({
    ...project,
    percent: progressPercent(project.current_donation, project.target_donation),
  }));
  const activeIndex = rankedProjects.findIndex((project) => project.id === activeProjectId);
  const resolvedActiveIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeProject = rankedProjects[resolvedActiveIndex];
  const showHeroVisual = projectsLoading || (!projectsError && rankedProjects.length > 0);
  const heroInnerClass = showHeroVisual ? styles.heroInner : `${styles.heroInner} ${styles.heroInnerSolo}`;
  const deckReserve = `${Math.max(0, rankedProjects.length - 1) * 28}px`;

  const markHeroImageFailed = (projectId) => {
    setFailedHeroImages((failed) => {
      const next = new Set(failed);
      next.add(projectId);
      return next;
    });
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={`container ${styles.heroRail}`} aria-hidden="true">
          <span>CareConnect / platform aksi sosial</span>
        </div>

        <div className={`container ${heroInnerClass}`}>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>
              Dari niat baik menjadi <em>dampak nyata.</em>
            </h1>
            <p className={styles.heroDesc}>
              Temukan kegiatan yang telah ditinjau untuk didukung melalui donasi atau relawan.
            </p>

            <div className={styles.heroActions}>
              <Link to="/projects" className={styles.primaryAction}>
                Jelajahi charity
                <ArrowRightIcon aria-hidden="true" />
              </Link>
              <Link to={user ? '/relawan' : '/login?redirect=%2Frelawan'} className={styles.secondaryAction}>
                {user ? 'Daftar sebagai relawan' : 'Jadi relawan'}
              </Link>
            </div>

            <ol className={styles.trustList}>
              {TRUST_POINTS.map((point, index) => (
                <li key={point}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  {point}
                </li>
              ))}
            </ol>
          </div>

          {showHeroVisual && (
            <aside className={styles.heroVisual} aria-label="Charity pilihan">
              {projectsLoading ? (
                <SkeletonGroup label="Memuat charity pilihan..." className={styles.featurePanel}>
                  <div className={styles.featureTopline}>
                    <Skeleton width={112} height={12} />
                    <Skeleton width={36} height={12} />
                  </div>
                  <Skeleton className={styles.featureMedia} height="auto" radius="0" />
                  <div className={styles.featureBody}>
                    <Skeleton width={90} height={12} />
                    <Skeleton width="82%" height={25} />
                    <Skeleton width="100%" height={4} />
                    <Skeleton width="62%" height={14} />
                  </div>
                </SkeletonGroup>
              ) : (
                activeProject && (
                  <div
                    className={styles.campaignDeck}
                    style={{ '--deck-reserve': deckReserve }}
                    aria-label={`${rankedProjects.length} charity pilihan`}
                  >
                    {rankedProjects.map((project, index) => {
                      const projectImage = project.image_url ? projectImageUrl(project.image_url) : null;
                      const showProjectImage = projectImage && !failedHeroImages.has(project.id);
                      const isActive = project.id === activeProject.id;
                      const deckDepth = rankedProjects.length - Math.abs(index - resolvedActiveIndex);

                      return (
                        <article
                          key={project.id}
                          className={`${styles.featurePanel} ${styles.deckCard} ${
                            isActive ? styles.deckCardActive : ''
                          }`}
                          style={{ '--deck-index': index, '--deck-depth': deckDepth }}
                          onMouseEnter={() => setActiveProjectId(project.id)}
                        >
                          <Link
                            to={`/projects/${project.id}`}
                            className={styles.featureCardLink}
                            aria-label={`Lihat charity ${project.title}`}
                            onFocus={() => setActiveProjectId(project.id)}
                          >
                            <div className={styles.featureTopline}>
                              <span>Kampanye pilihan</span>
                              <span>
                                {String(index + 1).padStart(2, '0')} / {String(rankedProjects.length).padStart(2, '0')}
                              </span>
                            </div>

                            <div className={styles.featureMedia}>
                              {showProjectImage ? (
                                <img
                                  src={projectImage}
                                  alt={project.title}
                                  onError={() => markHeroImageFailed(project.id)}
                                />
                              ) : (
                                <span className={styles.featureFallback} aria-hidden="true">
                                  <span>CareConnect</span>
                                  <strong>{categoryLabel(project.category)}</strong>
                                  <b aria-hidden="true">CC</b>
                                </span>
                              )}
                              <span className={styles.featureCategory}>{categoryLabel(project.category)}</span>
                            </div>

                            <div className={styles.featureBody}>
                              <h2 className={styles.featureTitle}>{project.title}</h2>

                              <div className={styles.featureNumbers}>
                                <div>
                                  <span>Terkumpul</span>
                                  <strong>{formatRupiahShort(project.current_donation)}</strong>
                                </div>
                                <div>
                                  <span>Target</span>
                                  <strong>{formatRupiahShort(project.target_donation)}</strong>
                                </div>
                              </div>

                              <div
                                className={styles.featureProgress}
                                role="progressbar"
                                aria-label={`Progres donasi ${project.title}`}
                                aria-valuenow={project.percent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              >
                                <span style={{ width: `${project.percent}%` }} />
                              </div>

                              <div className={styles.featureFooter}>
                                <span>{project.percent}% tercapai</span>
                                <span className={styles.featureDetail}>
                                  Lihat detail
                                  <ArrowUpRightIcon aria-hidden="true" />
                                </span>
                              </div>
                            </div>
                          </Link>

                          <span
                            className={`${styles.deckRailLabel} ${
                              index < resolvedActiveIndex ? styles.deckRailLabelLeft : styles.deckRailLabelRight
                            }`}
                            aria-hidden="true"
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                        </article>
                      );
                    })}
                  </div>
                )
              )}
            </aside>
          )}
        </div>
      </section>

      <section className={styles.impactStrip} aria-labelledby="impact-heading">
        <div className="container">
          <div className={styles.impactHeading}>
            <p>Rekam dampak</p>
            <h2 id="impact-heading">Angka yang berasal dari aksi nyata.</h2>
          </div>
          {statsError && (
            <div className={styles.impactError} role="status">
              <span>{statsError}</span>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Muat ulang
              </button>
            </div>
          )}
          <dl className={styles.impactGrid}>
            {IMPACT_ITEMS.map(({ key, label, note, format }, index) => (
              <div key={key} className={styles.impactItem}>
                <dt className={styles.impactLabel}>
                  <span className={styles.impactIndex} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {label}
                </dt>
                <dd className={styles.impactValue}>
                  {statsLoading ? <Skeleton width={86} height={30} /> : stats ? format(stats[key]) : '—'}
                </dd>
                <dd className={styles.impactNote}>{note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={styles.projects}>
        <div className="container">
          <div className={styles.projectsHeader}>
            <div>
              <p className={styles.sectionEyebrow}>Charity terbaru</p>
              <h2>Dukungan yang dibutuhkan hari ini.</h2>
            </div>
            <div className={styles.projectsIntro}>
              <p>Pilih kegiatan yang paling dekat dengan kepedulianmu. Setiap donasi diverifikasi sebelum dicatat.</p>
              <div className={styles.sectionActions}>
                <button type="button" onClick={handleGalangDana} className={styles.textButton}>
                  <PlusIcon aria-hidden="true" />
                  Ajukan galang dana
                </button>
                <Link to="/projects" className={styles.textButton}>
                  Lihat semua
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {flash && (
            <div className={styles.flash} role="status">
              {flash}
            </div>
          )}

          {projectsLoading ? (
            <SkeletonGroup label="Memuat charity terkini..." className={styles.projectsGrid}>
              {Array.from({ length: 3 }, (_, index) => (
                <SkeletonProjectCard key={index} />
              ))}
            </SkeletonGroup>
          ) : projectsError ? (
            <div className={styles.projectsError} role="alert">
              <div>
                <span aria-hidden="true">Koneksi / 01</span>
                <h3>Data charity belum tersambung.</h3>
                <p>{projectsError}</p>
              </div>
              <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                Coba lagi
                <ArrowRightIcon aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className={styles.projectsGrid}>
              {projects.length === 0 ? (
                <p className={styles.gridNote}>Belum ada charity aktif saat ini.</p>
              ) : (
                projects.map((project) => <ProjectCard key={project.id} project={project} />)
              )}
            </div>
          )}
        </div>
      </section>

      <section className={styles.cta}>
        <div className={`container ${styles.ctaInner}`}>
          <div>
            <p className={styles.ctaEyebrow}>Mulai dari satu tindakan</p>
            <h2>Temukan cara terbaikmu untuk membantu.</h2>
          </div>
          <div className={styles.ctaContent}>
            <p>Donasi, menjadi relawan, atau ajukan kegiatan sosial yang layak mendapat perhatian.</p>
            <div className={styles.ctaActions}>
              <Link to="/projects" className={styles.ctaPrimary}>
                Jelajahi charity
                <ArrowRightIcon aria-hidden="true" />
              </Link>
              {!user && (
                <Link to="/register" className={styles.ctaSecondary}>
                  Buat akun
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {showCreateModal && (
        <CreateCharityModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            setFlash('Galang dana berhasil dibuat dan sedang menunggu persetujuan admin.');
          }}
        />
      )}
    </div>
  );
}

export default Home;
