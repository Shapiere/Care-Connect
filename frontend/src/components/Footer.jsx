import { Link } from 'react-router-dom';
import Logo from './Logo';
import styles from './Footer.module.css';

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerContainer}`}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrand}>
            <div className={styles.brandGroup}>
              <div className={styles.logoMark} aria-hidden="true">
                <Logo size={44} variant="light" decorative />
              </div>
              <div className={styles.logoTextGroup}>
                <span className={styles.eyebrow}>INDONESIA • CHARITY, SAFELY</span>
                <h2 className={styles.footerLogoText}>CareConnect</h2>
                <p className={styles.footerTagline}>
                  Jembatan aman antara donatur dan kegiatan sosial yang bisa kamu percaya.
                </p>
                <p className={styles.footerSubTagline}>
                  Setiap galang dana ditinjau admin, dan setiap donasi diverifikasi sebelum dihitung.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.footerLinks}>
            <div className={styles.footerCol}>
              <h4 className={styles.footerColTitle}>PLATFORM</h4>
              <Link to="/projects">Semua Charity</Link>
              {/* Sebelumnya menunjuk ke /volunteer yang tidak pernah terdaftar sebagai route. */}
              <Link to="/relawan">Jadi Relawan</Link>
              <Link to="/about">Tentang Kami</Link>
            </div>
            <div className={styles.footerCol}>
              <h4 className={styles.footerColTitle}>AKUN</h4>
              <Link to="/login">Masuk</Link>
              <Link to="/register">Daftar Akun</Link>
              <Link to="/riwayat-donasi">Riwayat Donasi</Link>
              <Link to="/galang-dana-saya">Galang Dana Saya</Link>
            </div>
            <div className={styles.footerCol}>
              <h4 className={styles.footerColTitle}>KONTAK</h4>
              <a href="mailto:halo@careconnect.id" className={styles.contactEmail}>
                halo@careconnect.id
              </a>
              <a href="https://wa.me/6281234567890" target="_blank" rel="noopener noreferrer">
                +62 812 3456 7890
              </a>
            </div>
          </div>
        </div>

        <p className={styles.footerNote}>
          Proyek pembelajaran — seluruh data dan kegiatan yang ditampilkan bersifat demo, bukan penggalangan dana
          sungguhan.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
