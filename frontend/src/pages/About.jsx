import { ArrowRightIcon, CheckIcon } from '@heroicons/react/24/outline';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import styles from './About.module.css';

const PROCESS_STEPS = [
  {
    index: '01',
    title: 'Pengajuan',
    detail: 'Pemilik kegiatan mengirim cerita, target, tenggat, dan bukti pendukung.',
  },
  { index: '02', title: 'Peninjauan', detail: 'Admin menilai pengajuan sebelum kegiatan dapat tampil secara publik.' },
  {
    index: '03',
    title: 'Kontribusi',
    detail: 'Donatur dan relawan memilih kegiatan yang paling dekat dengan kepeduliannya.',
  },
  { index: '04', title: 'Verifikasi', detail: 'Donasi dihitung setelah bukti ditinjau; status relawan juga tercatat.' },
];

const PRINCIPLES = [
  {
    index: '01',
    title: 'Transparansi sebelum skala',
    description:
      'Progres berasal dari transaksi terverifikasi, bukan angka promosi atau klaim yang tidak dapat dibuktikan.',
  },
  {
    index: '02',
    title: 'Privasi pada batas data',
    description:
      'Informasi publik dipilih secara eksplisit agar nomor kontak dan bukti pembayaran tidak ikut terekspos.',
  },
  {
    index: '03',
    title: 'Alur yang dapat ditinjau',
    description: 'Setiap perubahan status memiliki pemilik, alasan, dan langkah berikutnya yang jelas bagi pengguna.',
  },
];

const CHECKLIST = [
  'Pengajuan ditinjau sebelum tayang',
  'Bukti transfer diverifikasi manual',
  'Total dihitung ulang dari donasi valid',
  'Data kontak tidak tampil di ruang publik',
];

function About() {
  const { user } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={`container ${styles.heroRail}`} aria-hidden="true">
          <span>CareConnect / tentang platform</span>
          <span>Proses · Privasi · Akuntabilitas</span>
        </div>

        <div className={styles.heroContent}>
          <div className={`container ${styles.heroInner}`}>
            <div>
              <p className={styles.eyebrow}>Tentang CareConnect</p>
              <h1 className={styles.heroTitle}>
                Kepercayaan dibangun
                <em>lewat proses yang terlihat.</em>
              </h1>
            </div>
            <div className={styles.heroIntro}>
              <p>
                CareConnect menghubungkan orang yang ingin membantu dengan kegiatan sosial yang membutuhkan dukungan,
                melalui alur donasi dan relawan yang dapat ditinjau dari awal sampai akhir.
              </p>
              <div className={styles.heroActions}>
                <Link to="/projects" className={styles.primaryAction}>
                  Jelajahi charity
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
                <a href="#cara-kerja" className={styles.secondaryAction}>
                  Lihat cara kerja
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.processSection} id="cara-kerja" aria-labelledby="process-heading">
        <div className={`container ${styles.processGrid}`}>
          <div className={styles.processBoard}>
            <div className={styles.boardTopline}>
              <span>Alur kontribusi</span>
              <span>01—04</span>
            </div>
            <ol>
              {PROCESS_STEPS.map((step) => (
                <li key={step.index}>
                  <span className={styles.processIndex}>{step.index}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className={styles.processContent}>
            <p className={styles.eyebrow}>Cara kerja</p>
            <h2 id="process-heading">
              <span>Bantuan yang baik perlu</span> <span>struktur yang jelas.</span>
            </h2>
            <p className={styles.processLead}>
              Platform ini tidak menganggap kepercayaan sebagai slogan. Kepercayaan diterjemahkan menjadi pemeriksaan,
              pembatasan akses, status yang eksplisit, dan angka yang dapat ditelusuri.
            </p>
            <ul className={styles.checklist}>
              {CHECKLIST.map((item) => (
                <li key={item}>
                  <CheckIcon aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.principlesSection} aria-labelledby="principles-heading">
        <div className={`container ${styles.principlesInner}`}>
          <div className={styles.sectionHeader}>
            <p className={styles.eyebrow}>Prinsip produk</p>
            <h2 id="principles-heading">Tiga keputusan yang menjaga kepercayaan.</h2>
          </div>
          <ol className={styles.principlesGrid}>
            {PRINCIPLES.map((principle) => (
              <li key={principle.index}>
                <span>{principle.index}</span>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.scopeSection}>
        <div className={`container ${styles.scopeGrid}`}>
          <div>
            <p className={styles.eyebrow}>Batas portofolio</p>
            <h2>Demo yang jujur lebih kuat daripada klaim peluncuran palsu.</h2>
          </div>
          <div className={styles.scopeContent}>
            <p>
              CareConnect adalah proyek pembelajaran full-stack dengan data fiktif. Ia mendemonstrasikan alur produk,
              keamanan data, pengujian, dan keputusan arsitektur—bukan layanan penggalangan dana yang sedang beroperasi.
            </p>
            <div className={styles.scopeActions}>
              <Link to="/projects" className={styles.primaryAction}>
                Lihat produknya
                <ArrowRightIcon aria-hidden="true" />
              </Link>
              {!user && (
                <Link to="/register" className={styles.secondaryAction}>
                  Coba akun demo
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
