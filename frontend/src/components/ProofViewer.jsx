import { useEffect, useState } from 'react';
import useModalBehavior from '../hooks/useModalBehavior';
import { fetchProofObjectUrl } from '../lib/api';
import styles from './ProofViewer.module.css';

/**
 * Penampil bukti transfer.
 *
 * Bukti transfer sekarang berada di balik endpoint ber-autentikasi, sehingga
 * tidak bisa lagi dipasang sebagai <a href> atau <img src> biasa — header
 * Authorization tidak ikut terkirim pada navigasi biasa. File diambil sebagai
 * blob lalu ditampilkan lewat object URL, yang dilepas kembali saat ditutup.
 */
export default function ProofViewer({ filename, donorName, onClose }) {
  const { ref, onOverlayClick } = useModalBehavior(onClose);
  const [objectUrl, setObjectUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let revoked = false;
    let url = '';

    fetchProofObjectUrl(filename)
      .then((created) => {
        if (revoked) {
          URL.revokeObjectURL(created);
          return;
        }
        url = created;
        setObjectUrl(created);
      })
      .catch((err) => setError(err.message));

    return () => {
      revoked = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [filename]);

  return (
    <div className={styles.overlay} onClick={onOverlayClick}>
      <div className={styles.modal} ref={ref} role="dialog" aria-modal="true" aria-label="Bukti transfer">
        <div className={styles.header}>
          <span className={styles.title}>Bukti transfer — {donorName}</span>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Tutup">
            &times;
          </button>
        </div>
        <div className={styles.body}>
          {error ? (
            <p className={styles.error}>{error}</p>
          ) : objectUrl ? (
            <img src={objectUrl} alt="Bukti transfer donasi" className={styles.image} />
          ) : (
            <p className={styles.loading}>Memuat bukti transfer...</p>
          )}
        </div>
      </div>
    </div>
  );
}
