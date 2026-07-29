import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { formatNumber, formatRupiahShort } from '../lib/format';
import {
  CheckBadgeIcon,
  BuildingOffice2Icon,
  AcademicCapIcon,
  GlobeAltIcon,
  ShieldCheckIcon,
  HeartIcon,
  UserGroupIcon,
  SparklesIcon,
  EyeIcon,
  RocketLaunchIcon,
  HandRaisedIcon,
} from '@heroicons/react/24/outline';
import styles from './About.module.css';

// Klaim di bawah hanya menyebut alur yang benar-benar berjalan di aplikasi.
const ABOUT_CHECKLIST = [
  'Setiap galang dana ditinjau admin sebelum tayang',
  'Bukti transfer diverifikasi manual satu per satu',
  'Total dana selalu dihitung ulang dari donasi terverifikasi',
  'Daftar donatur terbuka tanpa memaparkan data kontak',
];

/**
 * Angka statistik diambil dari /api/stats.
 *
 * Sebelumnya bagian ini menampilkan "5.000+ Donatur" dan "Rp 2M+ Tersalurkan"
 * yang seluruhnya karangan. Di portfolio, angka yang tidak bisa dibuktikan
 * justru mengurangi kredibilitas — lebih baik menampilkan data apa adanya.
 */
const STAT_CARDS = [
  { key: 'totalDonors', label: 'Donatur Terverifikasi', icon: HeartIcon, format: formatNumber },
  { key: 'activeProjects', label: 'Charity Tayang', icon: SparklesIcon, format: formatNumber },
  { key: 'totalVolunteers', label: 'Relawan Diterima', icon: UserGroupIcon, format: formatNumber },
  { key: 'totalFunds', label: 'Dana Tersalurkan', icon: RocketLaunchIcon, format: formatRupiahShort },
];

const VALUES = [
  {
    icon: EyeIcon,
    title: 'Transparansi',
    desc: 'Setiap rupiah yang masuk bisa dilacak. Kami percaya keterbukaan adalah fondasi kepercayaan.',
  },
  {
    icon: HandRaisedIcon,
    title: 'Kolaborasi',
    desc: 'Menghubungkan donatur, relawan, dan organisasi dalam satu ekosistem yang saling mendukung.',
  },
  {
    icon: HeartIcon,
    title: 'Empati',
    desc: 'Setiap fitur dirancang dengan memahami kebutuhan mereka yang membutuhkan bantuan.',
  },
];

const PARTNERS = [
  {
    id: 1,
    Icon: BuildingOffice2Icon,
    name: 'Yayasan Peduli Nusantara',
    desc: 'Mitra sosial terpercaya sejak 2018',
    color: '#059669',
  },
  {
    id: 2,
    Icon: AcademicCapIcon,
    name: 'Universitas Indonesia',
    desc: 'Kolaborasi program relawan mahasiswa',
    color: '#3b82f6',
  },
  {
    id: 3,
    Icon: GlobeAltIcon,
    name: 'Green Earth Indonesia',
    desc: 'Gerakan lingkungan nasional',
    color: '#10b981',
  },
  {
    id: 4,
    Icon: ShieldCheckIcon,
    name: 'BNPB',
    desc: 'Mitra resmi penanggulangan bencana',
    color: '#f97316',
  },
];

function useInView(ref) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.15 },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref]);
  return visible;
}

function About() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const statsRef = useRef(null);
  const valuesRef = useRef(null);
  const aboutRef = useRef(null);
  const partnersRef = useRef(null);

  const statsVisible = useInView(statsRef);
  const valuesVisible = useInView(valuesRef);
  const aboutVisible = useInView(aboutRef);
  const partnersVisible = useInView(partnersRef);

  useEffect(() => {
    window.scrollTo(0, 0);

    const controller = new AbortController();
    api
      .get('/stats', { auth: false, signal: controller.signal })
      .then(({ data }) => setStats(data))
      .catch(() => setStats(null));
    return () => controller.abort();
  }, []);

  return (
    <div className={styles.page}>
      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroBg} />
        <div className={styles.heroGlow} />
        <div className="container">
          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}>Tentang CareConnect</p>
            <h1 className={styles.heroTitle}>
              Kami Percaya Setiap Orang Bisa
              <span className={styles.heroHighlight}> Membuat Perubahan</span>
            </h1>
            <p className={styles.heroDesc}>
              CareConnect hadir sebagai jembatan antara mereka yang ingin membantu dan mereka yang membutuhkan. Satu
              platform, jutaan harapan.
            </p>
            <div className={styles.heroActions}>
              <Link to="/projects" className={styles.heroBtnPrimary}>
                Mulai Berdonasi
              </Link>
              <a href="#tentang" className={styles.heroBtnOutline}>
                Pelajari Lebih Lanjut
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className={styles.stats} ref={statsRef}>
        <div className="container">
          <div className={`${styles.statsGrid} ${statsVisible ? styles.fadeUp : ''}`}>
            {STAT_CARDS.map((s, i) => (
              <div key={s.key} className={styles.statItem} style={{ transitionDelay: `${i * 100}ms` }}>
                <div className={styles.statIconWrap}>
                  <s.icon className={styles.statIcon} />
                </div>
                <p className={styles.statValue}>{stats ? s.format(stats[s.key]) : '—'}</p>
                <p className={styles.statLabel}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About ── */}
      <section className={styles.about} id="tentang" ref={aboutRef}>
        <div className="container">
          <div className={`${styles.aboutGrid} ${aboutVisible ? styles.fadeUp : ''}`}>
            <div className={styles.aboutImgCol}>
              <div className={styles.aboutImgWrap}>
                <img
                  src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800&h=600&fit=crop&q=80"
                  alt="Tim relawan CareConnect beraksi di lapangan"
                  className={styles.aboutImg}
                  loading="lazy"
                />
                <div className={styles.aboutImgBadge}>
                  <span className={styles.aboutImgBadgeValue}>Sejak 2018</span>
                  <span className={styles.aboutImgBadgeLabel}>Melayani Indonesia</span>
                </div>
              </div>
            </div>
            <div className={styles.aboutContent}>
              <p className={styles.eyebrow}>Siapa Kami</p>
              <h2 className={styles.aboutTitle}>Bersama Menciptakan Dampak Positif untuk Masyarakat</h2>
              <p className={styles.aboutDesc}>
                CareConnect adalah platform crowdsourcing terintegrasi yang menghubungkan organisasi sosial dengan
                individu yang ingin berkontribusi bagi sesama. Setiap aksi kecil, baik tenaga maupun materi, memiliki
                dampak besar jika dikelola dengan transparan dan efisien.
              </p>
              <ul className={styles.aboutChecklist}>
                {ABOUT_CHECKLIST.map((item) => (
                  <li key={item} className={styles.aboutCheckItem}>
                    <CheckBadgeIcon className={styles.aboutCheckIcon} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div>
                <Link to="/projects" className={styles.aboutBtn}>
                  Jelajahi Charity →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Values ── */}
      <section className={styles.values} ref={valuesRef}>
        <div className="container">
          <div className={styles.sectionCenter}>
            <p className={styles.eyebrow}>Nilai Kami</p>
            <h2 className={styles.sectionTitle}>Prinsip yang Menggerakkan Kami</h2>
            <p className={styles.sectionSubtitle}>
              Setiap keputusan yang kami ambil berakar pada tiga nilai fundamental ini
            </p>
          </div>
          <div className={`${styles.valuesGrid} ${valuesVisible ? styles.fadeUp : ''}`}>
            {VALUES.map((v, i) => (
              <div key={i} className={styles.valueCard} style={{ transitionDelay: `${i * 120}ms` }}>
                <div className={styles.valueIconWrap}>
                  <v.icon className={styles.valueIcon} />
                </div>
                <h3 className={styles.valueTitle}>{v.title}</h3>
                <p className={styles.valueDesc}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partners ── */}
      <section className={styles.partner} ref={partnersRef}>
        <div className="container">
          <div className={styles.sectionCenter}>
            <p className={styles.eyebrow}>Mitra Kami</p>
            <h2 className={styles.sectionTitle}>Dipercaya oleh Banyak Pihak</h2>
            <p className={styles.sectionSubtitle}>
              Bersama mitra terpercaya, kami wujudkan dampak sosial yang lebih luas
            </p>
          </div>
          <div className={`${styles.partnerGrid} ${partnersVisible ? styles.fadeUp : ''}`}>
            {PARTNERS.map((p, i) => (
              <div
                key={p.id}
                className={styles.partnerCard}
                style={{ '--partner-color': p.color, transitionDelay: `${i * 100}ms` }}
              >
                <div className={styles.partnerIconWrap}>
                  <p.Icon className={styles.partnerIcon} style={{ color: p.color }} aria-hidden="true" />
                </div>
                <h3 className={styles.partnerName}>{p.name}</h3>
                <p className={styles.partnerDesc}>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={styles.cta}>
        <div className={styles.ctaGlow} />
        <div className="container">
          <div className={styles.ctaInner}>
            <p className={styles.ctaEyebrow}>* BERGABUNG SEKARANG</p>
            <h2 className={styles.ctaTitle}>Siap Berkontribusi?</h2>
            <p className={styles.ctaDesc}>
              Bergabunglah dengan ribuan orang baik lainnya. Setiap langkah kecilmu berarti besar bagi mereka.
            </p>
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
    </div>
  );
}

export default About;
