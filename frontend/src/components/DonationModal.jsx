import { ArrowUpTrayIcon, CheckCircleIcon, ShieldCheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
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
const SUPPORTED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function formatFileSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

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
    setProofImage(null);
    if (!SUPPORTED_PROOF_TYPES.includes(file.type)) {
      setErrorMsg('Format bukti transfer harus JPG, PNG, atau WebP.');
      event.target.value = '';
      return;
    }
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
          <div className={styles.headerCopy}>
            <p className={styles.eyebrow}>Donasi / verifikasi manual</p>
            <h2 className={styles.title} id="donation-modal-title">
              {projectTitle}
            </h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Tutup">
            <XMarkIcon aria-hidden="true" />
          </button>
        </div>

        {done ? (
          <div className={styles.successBox} role="status">
            <CheckCircleIcon aria-hidden="true" />
            <p className={styles.successEyebrow}>Bukti berhasil dikirim</p>
            <p className={styles.successTitle}>Bukti donasi diterima.</p>
            <p className={styles.successDesc}>
              {user
                ? 'Admin akan memverifikasi bukti tersebut. Statusnya dapat dipantau melalui halaman Riwayat Donasi.'
                : 'Admin akan memverifikasi bukti tersebut. Karena ini adalah simulasi portofolio, tidak ada transaksi uang sungguhan.'}
            </p>
            <button type="button" className={styles.btnSubmit} onClick={onClose}>
              Kembali ke charity
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form} aria-describedby="donation-demo-notice">
            <div className={styles.demoNotice} id="donation-demo-notice">
              <span>Demo portofolio</span>
              <p>Tidak memproses uang sungguhan. Gunakan gambar contoh sebagai bukti transfer.</p>
            </div>

            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                {errorMsg}
              </div>
            )}

            <fieldset className={styles.amountFieldset}>
              <legend className={styles.label}>
                Pilih nominal <span className={styles.required}>*</span>
              </legend>
              <div className={styles.chips}>
                {NOMINAL_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`${styles.chip} ${selectedOption === option.value ? styles.chipActive : ''}`}
                    aria-pressed={selectedOption === option.value}
                    onClick={() => {
                      setSelectedOption(option.value);
                      setCustomAmount('');
                      setErrorMsg('');
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {selectedOption === 'other' && (
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="custom-donation-amount">
                  Nominal lainnya <span className={styles.required}>*</span>
                </label>
                <div className={styles.amountInputWrap}>
                  <span>Rp</span>
                  <input
                    id="custom-donation-amount"
                    type="text"
                    inputMode="numeric"
                    className={styles.input}
                    placeholder="Minimal 10.000"
                    value={customAmount ? formatNumber(Number(customAmount)) : ''}
                    onChange={(event) => {
                      setCustomAmount(event.target.value.replace(/\D/g, ''));
                      setErrorMsg('');
                    }}
                    required
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="donation-proof">
                Bukti transfer <span className={styles.required}>*</span>
              </label>
              <div className={styles.fileField}>
                <input
                  id="donation-proof"
                  type="file"
                  accept={SUPPORTED_PROOF_TYPES.join(',')}
                  className={styles.fileInput}
                  onChange={handleFileChange}
                  aria-describedby="donation-proof-help"
                  aria-required="true"
                />
                <label
                  htmlFor="donation-proof"
                  className={`${styles.fileLabel} ${proofImage ? styles.fileLabelDone : ''}`}
                >
                  <ArrowUpTrayIcon aria-hidden="true" />
                  <span className={styles.fileCopy}>
                    <strong>{proofImage ? proofImage.name : 'Unggah bukti transfer'}</strong>
                    <small id="donation-proof-help">
                      {proofImage
                        ? `${formatFileSize(proofImage.size)} · siap dikirim`
                        : 'JPG, PNG, atau WebP · maksimal 2 MB'}
                    </small>
                  </span>
                  <span className={styles.fileAction}>{proofImage ? 'Ganti' : 'Pilih file'}</span>
                </label>
              </div>
            </div>

            {!user && (
              <div className={styles.guestSection}>
                <div className={styles.guestHeader}>
                  <p>Data donatur</p>
                  <span>Kontak hanya digunakan untuk konfirmasi donasi dan tidak ditampilkan secara publik.</span>
                </div>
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
                      required={!isAnonymous}
                      autoComplete="name"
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
                      required
                      autoComplete="tel"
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
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
            )}

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="donation-message">
                Pesan untuk pengelola <span className={styles.optional}>Opsional</span>
              </label>
              <textarea
                id="donation-message"
                className={styles.textarea}
                placeholder="Tulis dukungan singkat atau kosongkan bagian ini."
                value={pesan}
                maxLength={500}
                onChange={(event) => setPesan(event.target.value)}
                rows={3}
              />
            </div>

            <div className={styles.verificationNote}>
              <ShieldCheckIcon aria-hidden="true" />
              <p>
                <strong>Verifikasi manual</strong>
                <span>Bukti diperiksa admin sebelum nominal ditambahkan ke progres charity.</span>
              </p>
            </div>

            <button type="submit" className={styles.btnSubmit} disabled={submitting}>
              {submitting ? 'Mengirim bukti...' : 'Kirim untuk diverifikasi'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
