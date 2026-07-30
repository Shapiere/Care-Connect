import { Link } from 'react-router-dom';
import styles from './NotFound.module.css';

export default function NotFound() {
  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>CareConnect / navigasi</p>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 className={styles.title}>Halaman tidak ditemukan</h1>
      <p className={styles.desc}>
        Alamat yang kamu buka mungkin sudah dipindahkan atau tidak pernah ada. Coba mulai dari halaman utama.
      </p>
      <div className={styles.actions}>
        <Link to="/" className="btn btn-primary">
          Kembali ke Beranda
        </Link>
        <Link to="/projects" className="btn btn-outline">
          Lihat Charity
        </Link>
      </div>
    </div>
  );
}
