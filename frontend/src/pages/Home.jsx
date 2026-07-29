import {
  ChartBarIcon,
  CheckBadgeIcon,
  CurrencyDollarIcon,
  FireIcon,
  HandRaisedIcon,
  PlusIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CreateCharityModal from '../components/CreateCharityModal';
import Logo from '../components/Logo';
import ProjectCard, { CategoryImageFallback } from '../components/ProjectCard';
import { Skeleton, SkeletonGroup, SkeletonProjectCard } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { formatNumber, formatRupiahShort, progressPercent } from '../lib/format';
import styles from './Home.module.css';

/**
 * Angka pada strip dampak diambil dari /api/stats.
 *
 * Sebelumnya konstanta ini berisi nilai karangan ("1.2K donatur", "Rp 48 Jt")
 * dan bahkan tidak pernah dirender sama sekali — dead code yang menyesatkan.
 */
const IMPACT_CARDS = [
  { key: 'activeProjects', Icon: ChartBarIcon, label: 'Charity Aktif', color: '#1a8c6e', format: formatNumber },
  { key: 'totalDonors', Icon: UsersIcon, label: 'Total Donatur', color: '#3b82f6', format: formatNumber },
  {
    key: 'totalFunds',
    Icon: CurrencyDollarIcon,
    label: 'Dana Tersalurkan',
    color: '#f97316',
    format: formatRupiahShort,
  },
  { key: 'totalVolunteers', Icon: HandRaisedIcon, label: 'Relawan Aktif', color: '#8b5cf6', format: formatNumber },
];

function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/projects?limit=3', { auth: false, signal: controller.signal })
      .then(({ data }) => setProjects(data ?? []))
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false));

    api
      .get('/stats', { auth: false, signal: controller.signal })
      .then(({ data }) => setStats(data))
      .catch(() => setStats(null));

    return () => controller.abort();
  }, []);

  const handleGalangDana = () => {
    if (user) setShowCreateModal(true);
    else navigate('/login?redirect=%2Fgalang-dana-saya');
  };

  const trending = projects.slice(0, 3).map((project) => ({
    ...project,
    percent: progressPercent(project.current_donation, project.target_donation),
  }));
  const [featured, ...supporting] = trending;

  // Kolom visual tetap dipesan selama loading supaya hero tidak melompat saat
  // data tiba; kalau memang tidak ada project sama sekali hero jatuh ke satu kolom.
  const showHeroVisual = projectsLoading || trending.length > 0;
  const heroInnerClass = showHeroVisual ? styles.heroInner : `${styles.heroInner} ${styles.heroInnerSolo}`;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroBlob1} />
        <div className={styles.heroBlob2} />

        <div className={`container ${heroInnerClass}`}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <span className={styles.heroBadgeDot} />
              <Logo size={16} />
              Donasi & Relawan dalam Satu Tempat
            </div>

            <h1 className={styles.heroTitle}>
              <span className={styles.heroLine}>
                Bersama Kita <span className={styles.heroHighlight}>Peduli</span>,
              </span>
              <span className={styles.heroLine}>
                Bersama Kita <span className={styles.heroHighlight}>Berbagi</span>
              </span>
            </h1>

            <p className={styles.heroDesc}>
              CareConnect menghubungkan donatur dan relawan dengan kegiatan sosial nyata. Setiap kontribusi, sekecil apa
              pun, membuat perbedaan.
            </p>

            <div className={styles.heroActions}>
              <Link to="/projects" className="btn btn-primary">
                Mulai Donasi
              </Link>
              <Link to={user ? '/relawan' : '/login?redirect=%2Frelawan'} className="btn btn-outline">
                {user ? 'Gabung Relawan' : 'Jadi Relawan'}
              </Link>
            </div>

            {/* Klaim di bawah ini menggambarkan alur yang benar-benar ada di aplikasi. */}
            <div className={styles.heroTrust}>
              <CheckBadgeIcon className={styles.trustIcon} aria-hidden="true" />
              <span>Galang dana ditinjau admin</span>
              <span className={styles.trustDot}>•</span>
              <CheckBadgeIcon className={styles.trustIcon} aria-hidden="true" />
              <span>Donasi diverifikasi manual</span>
              <span className={styles.trustDot}>•</span>
              <CheckBadgeIcon className={styles.trustIcon} aria-hidden="true" />
              <span>Progres terbuka</span>
            </div>
          </div>

          {/* Satu kartu utama + kartu pendukung yang mengalir ke bawah. Versi
              sebelumnya menumpuk tiga kartu absolut dengan offset 120px, jadi
              judul kartu belakang selalu tertutup begitu datanya bukan mockup. */}
          {showHeroVisual && (
            <div className={styles.heroVisual}>
              {projectsLoading ? (
                <SkeletonGroup label="Memuat charity trending..." className={styles.cardsStack}>
                  <div className={styles.heroCardFeatured}>
                    <Skeleton className={styles.heroCardImg} height="auto" radius="0" />
                    <div className={styles.heroCardBody}>
                      <Skeleton height={18} width="76%" />
                      <Skeleton height={6} radius="var(--radius-full)" />
                      <div className={styles.heroCardMeta}>
                        <Skeleton width={118} height={12} />
                        <Skeleton width={30} height={12} />
                      </div>
                    </div>
                  </div>
                  {[0, 1].map((index) => (
                    <div key={index} className={styles.heroCardMini}>
                      <Skeleton width={30} height={30} radius="var(--radius-full)" />
                      <div className={styles.heroCardMiniBody}>
                        <Skeleton height={14} width="70%" />
                        <Skeleton height={6} radius="var(--radius-full)" />
                      </div>
                      <Skeleton width={30} height={12} />
                    </div>
                  ))}
                </SkeletonGroup>
              ) : (
                <div className={styles.cardsStack}>
                  {featured && (
                    <div className={styles.heroCardFeatured}>
                      <div className={styles.heroCardImg}>
                        {featured.image_url ? (
                          <>
                            <img
                              src={projectImageUrl(featured.image_url)}
                              alt=""
                              className={styles.heroCardImgEl}
                              loading="lazy"
                            />
                            {/* Vignette hanya untuk foto asli; di atas placeholder ia justru
                              membuat gradien kategori terlihat kotor. */}
                            <div className={styles.heroCardImgOverlay} />
                          </>
                        ) : (
                          <CategoryImageFallback category={featured.category} />
                        )}
                        <span className={styles.heroCardBadge}>
                          <FireIcon className={styles.trendingIcon} aria-hidden="true" />
                          Trending #1
                        </span>
                      </div>
                      <div className={styles.heroCardBody}>
                        <p className={styles.heroCardTitle}>{featured.title}</p>
                        <div className={styles.heroCardProgressBar}>
                          <div className={styles.heroCardProgressFill} style={{ width: `${featured.percent}%` }} />
                        </div>
                        <div className={styles.heroCardMeta}>
                          <span className={styles.heroCardCollected}>
                            {formatRupiahShort(featured.current_donation)} terkumpul
                          </span>
                          <span className={styles.heroCardPct}>{featured.percent}%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {supporting.map((project, index) => (
                    <div key={project.id} className={styles.heroCardMini}>
                      <span className={styles.heroCardRank}>#{index + 2}</span>
                      <div className={styles.heroCardMiniBody}>
                        <p className={styles.heroCardMiniTitle}>{project.title}</p>
                        <div className={styles.heroCardProgressBar}>
                          <div className={styles.heroCardProgressFill} style={{ width: `${project.percent}%` }} />
                        </div>
                      </div>
                      <span className={styles.heroCardMiniPct}>{project.percent}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className={styles.impactStrip}>
        <div className={`container ${styles.impactGrid}`}>
          {IMPACT_CARDS.map(({ key, Icon, label, color, format }) => (
            <div key={key} className={styles.impactCard}>
              <Icon className={styles.impactIcon} style={{ color }} aria-hidden="true" />
              <span className={styles.impactValue}>
                {stats ? format(stats[key]) : <Skeleton width={84} height={21} />}
              </span>
              <span className={styles.impactLabel}>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.projects}>
        <div className="container">
          <div className={styles.sectionHeaderDark}>
            <p className={styles.eyebrowDark}>* CHARITY SOSIAL</p>
            <h2 className={styles.sectionTitleDark}>
              Charity Terkini. <br /> <span className={styles.italicHighlight}>Bantu mereka sekarang.</span>
            </h2>
            <p className={styles.sectionSubtitleDark}>
              Temukan dan dukung kegiatan sosial yang sedang membutuhkan bantuan.
            </p>
            <div className={styles.sectionActions}>
              <button type="button" onClick={handleGalangDana} className="btn btn-primary">
                <PlusIcon style={{ width: '18px', height: '18px' }} aria-hidden="true" /> Galang Dana
              </button>
              <Link to="/projects" className="btn btn-outline" style={{ borderColor: '#e5e5e5' }}>
                Lihat Semua →
              </Link>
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
        <div className={styles.ctaGlow} />
        <div className="container">
          <div className={styles.ctaInner}>
            <p className={styles.ctaEyebrow}>* BERGABUNG SEKARANG</p>
            <h2 className={styles.ctaTitle}>Siap Berkontribusi?</h2>
            <p className={styles.ctaDesc}>Setiap langkah kecilmu berarti besar bagi mereka.</p>
            <div className={styles.ctaActions}>
              <Link to="/projects" className={styles.ctaBtnWhite}>
                Jelajahi Charity
              </Link>
              {!user && (
                <Link to="/register" className={styles.ctaBtnGhost}>
                  Daftar Sekarang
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
