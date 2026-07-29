import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatNumber } from '../lib/format';
import styles from './DonasiPage.module.css';

const NOMINAL_SUGGESTIONS = [10000, 25000, 50000, 100000, 250000, 500000];
const MAX_PROOF_BYTES = 2 * 1024 * 1024;

export default function DonasiPage() {
  const [searchParams] = useSearchParams();
  const urlProjectId = searchParams.get('project_id') ?? '';

  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [projectId, setProjectId] = useState(urlProjectId);
  const [amount, setAmount] = useState('');
  const [proofImage, setProofImage] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [pesan, setPesan] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/projects?limit=50', { auth: false, signal: controller.signal })
      .then(({ data }) => setProjects(data ?? []))
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));
    return () => controller.abort();
  }, []);

  // Object URL milik preview harus dilepas agar tidak menahan memori.
  useEffect(() => () => proofPreview && URL.revokeObjectURL(proofPreview), [proofPreview]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    setErrorMsg('');
    if (!file) return;

    if (file.size > MAX_PROOF_BYTES) {
      setErrorMsg('Ukuran bukti transfer maksimal 2MB.');
      event.target.value = '';
      return;
    }

    setProofImage(file);
    setProofPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const resetForm = () => {
    setProjectId(urlProjectId);
    setAmount('');
    setProofImage(null);
    setProofPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setPesan('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!projectId) return setErrorMsg('Silakan pilih charity terlebih dahulu.');
    if (!amount || Number(amount) < 10000) return setErrorMsg('Jumlah donasi minimal Rp 10.000.');
    if (!proofImage) return setErrorMsg('Bukti transfer wajib diunggah.');

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('project_id', projectId);
      payload.append('amount', amount);
      payload.append('proof_image', proofImage);
      if (pesan) payload.append('message', pesan);

      await api.post('/donations', payload);

      setSuccessMsg('Donasi berhasil dikirim! Bukti transfermu sedang diverifikasi admin.');
      resetForm();
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>Beri Dampak</p>
          <h1 className={styles.title}>Donasi Sekarang</h1>
          <div className={styles.accentBar} />
        </div>

        {successMsg && (
          <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
            {successMsg}{' '}
            <Link to="/riwayat-donasi" className={styles.alertLink}>
              Lihat riwayat →
            </Link>
          </div>
        )}
        {errorMsg && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            {errorMsg}
          </div>
        )}

        <div className={styles.formCard}>
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="project_select">
                Pilih Charity <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                id="project_select"
                className={styles.select}
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
                disabled={loadingProjects}
                required
              >
                <option value="">{loadingProjects ? 'Memuat charity...' : '-- Pilih charity --'}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="amount_input">
                Jumlah Donasi (Rp) <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <span className={styles.sublabel}>Minimal Rp 10.000</span>
              <div className={styles.nominalSuggestions}>
                {NOMINAL_SUGGESTIONS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`${styles.nominalBtn} ${amount === String(value) ? styles.nominalBtnActive : ''}`}
                    onClick={() => setAmount(String(value))}
                  >
                    {formatNumber(value)}
                  </button>
                ))}
              </div>
              <input
                id="amount_input"
                type="text"
                inputMode="numeric"
                className={styles.input}
                placeholder="Masukkan nominal (contoh: 50000)"
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/\D/g, ''))}
                required
              />
              {amount && Number(amount) >= 10000 && (
                <span className={styles.sublabel} style={{ marginTop: 6 }}>
                  Rp {formatNumber(Number(amount))}
                </span>
              )}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="proof_input">
                Bukti Transfer <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                ref={fileInputRef}
                id="proof_input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className={styles.fileInput}
                onChange={handleFileChange}
              />
              <label htmlFor="proof_input" className={styles.fileLabel}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                {proofImage ? proofImage.name : 'Pilih gambar bukti transfer (maks 2MB)'}
              </label>
              {proofPreview && (
                <div className={styles.imgPreview}>
                  <img src={proofPreview} alt="Pratinjau bukti transfer" />
                </div>
              )}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="pesan_input">
                Pesan (opsional)
              </label>
              <textarea
                id="pesan_input"
                className={styles.textarea}
                placeholder="Tulis pesan atau doa untuk charity ini..."
                value={pesan}
                maxLength={500}
                onChange={(event) => setPesan(event.target.value)}
                rows={3}
              />
            </div>

            <button type="submit" className={styles.btnSubmit} disabled={submitting}>
              {submitting ? 'Mengirim...' : 'Kirim Donasi'}
            </button>
          </form>
        </div>

        <Link to="/riwayat-donasi" className={styles.linkRiwayat}>
          Lihat riwayat donasi saya →
        </Link>
      </div>
    </div>
  );
}
