import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import useModalBehavior from '../hooks/useModalBehavior';
import { api } from '../lib/api';
import { formatNumber } from '../lib/format';
import styles from './DonationModal.module.css';

const NOMINAL_OPTIONS = [
  { label: 'Rp 10.000', value: '10000' },
  { label: 'Rp 25.000', value: '25000' },
  { label: 'Rp 50.000', value: '50000' },
  { label: 'Rp 100.000', value: '100000' },
  { label: 'Rp 250.000', value: '250000' },
  { label: 'Lainnya', value: 'other' },
];

const MAX_PROOF_BYTES = 2 * 1024 * 1024;

export default function DonationModal({ projectId, projectTitle, onClose, onSuccess }) {
  const { user } = useAuth();
  const { ref, onOverlayClick } = useModalBehavior(onClose);

  const [selectedOption, setSelectedOption] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [proofImage, setProofImage] = useState(null);
  const [pesan, setPesan] = useState('');

  const [guest, setGuest] = useState({ name: '', email: '', phone: '' });
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [done, setDone] = useState(false);

  const amount = selectedOption === 'other' ? customAmount : selectedOption;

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
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (!amount || Number(amount) < 10000) {
      setErrorMsg('Jumlah donasi minimal Rp 10.000.');
      return;
    }
    if (!proofImage) {
      setErrorMsg('Bukti transfer wajib diunggah.');
      return;
    }
    if (!user) {
      if (!isAnonymous && !guest.name.trim()) {
        setErrorMsg('Nama wajib diisi, atau centang "Samarkan".');
        return;
      }
      if (!guest.email.trim() || !guest.phone.trim()) {
        setErrorMsg('Email dan nomor WhatsApp wajib diisi untuk donasi tanpa akun.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('project_id', projectId);
      payload.append('amount', amount);
      if (pesan) payload.append('message', pesan);
      payload.append('proof_image', proofImage);

      if (!user) {
        payload.append('guest_name', isAnonymous ? 'Hamba Allah' : guest.name);
        payload.append('guest_email', guest.email);
        payload.append('guest_phone', guest.phone);
      }

      await api.post('/donations', payload);

      setDone(true);
      onSuccess?.();
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onOverlayClick}>
      <div className={styles.modal} ref={ref} role="dialog" aria-modal="true" aria-labelledby="donation-modal-title">
        <div className={styles.header}>
          <h2 className={styles.title} id="donation-modal-title">
            Donasi: {projectTitle}
          </h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Tutup">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {done ? (
          <div className={styles.successBox} role="status">
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <p className={styles.successTitle}>Donasi terkirim!</p>
            <p className={styles.successDesc}>
              Bukti transfermu sedang diverifikasi admin. Statusnya bisa dipantau di halaman Riwayat Donasi.
            </p>
            <button type="button" className={styles.btnSubmit} onClick={onClose}>
              Tutup
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                {errorMsg}
              </div>
            )}

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="donation-amount">
                  Nominal <span className={styles.required}>*</span>
                </label>
                <select
                  id="donation-amount"
                  className={styles.select}
                  value={selectedOption}
                  onChange={(event) => {
                    setSelectedOption(event.target.value);
                    setCustomAmount('');
                    setErrorMsg('');
                  }}
                >
                  <option value="">Pilih nominal</option>
                  {NOMINAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="donation-proof">
                  Bukti transfer <span className={styles.required}>*</span>
                </label>
                <input
                  id="donation-proof"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={styles.fileInput}
                  onChange={handleFileChange}
                />
                <label
                  htmlFor="donation-proof"
                  className={`${styles.fileLabel} ${proofImage ? styles.fileLabelDone : ''}`}
                >
                  {proofImage ? `${proofImage.name.slice(0, 18)}...` : 'Pilih file'}
                </label>
              </div>
            </div>

            {selectedOption === 'other' && (
              <div className={styles.formGroup}>
                <input
                  type="text"
                  inputMode="numeric"
                  className={styles.input}
                  placeholder="Nominal (min. Rp 10.000)"
                  value={customAmount ? formatNumber(Number(customAmount)) : ''}
                  onChange={(event) => setCustomAmount(event.target.value.replace(/\D/g, ''))}
                  aria-label="Nominal donasi"
                  autoFocus
                />
              </div>
            )}

            {!user && (
              <div className={styles.guestSection}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="guest-name">
                      Nama <span className={styles.required}>*</span>
                    </label>
                    <input
                      id="guest-name"
                      type="text"
                      className={styles.input}
                      placeholder="Nama lengkap"
                      value={guest.name}
                      onChange={(event) => setGuest((g) => ({ ...g, name: event.target.value }))}
                      disabled={isAnonymous}
                    />
                    <label className={styles.checkboxLabel}>
                      <input
                        type="checkbox"
                        checked={isAnonymous}
                        onChange={(event) => setIsAnonymous(event.target.checked)}
                      />
                      Samarkan (Hamba Allah)
                    </label>
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="guest-phone">
                      WhatsApp <span className={styles.required}>*</span>
                    </label>
                    <input
                      id="guest-phone"
                      type="tel"
                      className={styles.input}
                      placeholder="081234567890"
                      value={guest.phone}
                      onChange={(event) => setGuest((g) => ({ ...g, phone: event.target.value }))}
                    />
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="guest-email">
                    Email <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    className={styles.input}
                    placeholder="Email aktif"
                    value={guest.email}
                    onChange={(event) => setGuest((g) => ({ ...g, email: event.target.value }))}
                  />
                </div>
              </div>
            )}

            <div className={styles.formGroup}>
              <input
                type="text"
                className={styles.input}
                placeholder="Pesan untuk charity (opsional)"
                value={pesan}
                maxLength={500}
                onChange={(event) => setPesan(event.target.value)}
                aria-label="Pesan untuk charity"
              />
            </div>

            <button type="submit" className={styles.btnSubmit} disabled={submitting}>
              {submitting ? 'Mengirim...' : 'Kirim Donasi'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
