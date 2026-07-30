import { ArrowUpTrayIcon, ShieldCheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import useModalBehavior from '../hooks/useModalBehavior';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/categories';
import { formatNumber } from '../lib/format';
import styles from './CreateCharityModal.module.css';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const todayISO = () => new Date().toISOString().slice(0, 10);

function formatFileSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function CreateCharityModal({ onClose, onSuccess, editData }) {
  const { ref, onOverlayClick } = useModalBehavior(onClose);
  const isEdit = Boolean(editData);

  const [form, setForm] = useState({
    title: editData?.title ?? '',
    description: editData?.description ?? '',
    target_donation: editData?.target_donation ? formatNumber(editData.target_donation) : '',
    deadline: editData?.deadline ? new Date(editData.deadline).toISOString().slice(0, 10) : '',
    category: editData?.category ?? 'LAINNYA',
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (event) => {
    const { name } = event.target;
    let { value } = event.target;

    if (name === 'target_donation') {
      const digits = value.replace(/\D/g, '');
      value = digits ? formatNumber(Number(digits)) : '';
    }

    setForm((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => ({ ...previous, [name]: '' }));
    setError('');
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    setError('');
    setImage(null);
    if (!file) return;

    if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
      setError('Format visual harus JPG, PNG, atau WebP.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('Ukuran visual maksimal 2 MB.');
      event.target.value = '';
      return;
    }

    setImage(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setFieldErrors({});

    try {
      const payload = new FormData();
      payload.append('title', form.title);
      payload.append('description', form.description);
      payload.append('category', form.category);
      payload.append('target_donation', form.target_donation.replace(/\./g, ''));
      payload.append('deadline', form.deadline);
      if (image) payload.append('image', image);

      const result = isEdit ? await api.put(`/projects/${editData.id}`, payload) : await api.post('/projects', payload);

      onSuccess(result.data);
    } catch (requestError) {
      setError(requestError.message);
      setFieldErrors(requestError.errors ?? {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onOverlayClick}>
      <div className={styles.modal} ref={ref} role="dialog" aria-modal="true" aria-labelledby="charity-modal-title">
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <p className={styles.eyebrow}>{isEdit ? 'Pengajuan / perbarui data' : 'Pengajuan / ditinjau admin'}</p>
            <h2 className={styles.title} id="charity-modal-title">
              {isEdit ? 'Perbarui galang dana.' : 'Mulai galang dana.'}
            </h2>
            <p className={styles.headerDescription}>
              {isEdit
                ? 'Pastikan informasi kegiatan tetap akurat dan dapat dipertanggungjawabkan.'
                : 'Susun pengajuan yang jelas agar admin dapat meninjaunya dengan tepat.'}
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Tutup">
            <XMarkIcon aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.reviewNotice}>
            <ShieldCheckIcon aria-hidden="true" />
            <p>
              <strong>{isEdit ? 'Perubahan tercatat' : 'Tidak langsung tayang'}</strong>
              <span>
                {isEdit
                  ? 'Status dan catatan review tetap dapat dipantau melalui halaman Galang Dana Saya.'
                  : 'Admin meninjau identitas kegiatan, cerita, dan target sebelum charity ditampilkan publik.'}
              </span>
            </p>
          </div>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <section className={styles.formSection} aria-labelledby="charity-identity-heading">
            <div className={styles.sectionHeader}>
              <span>01</span>
              <div>
                <h3 id="charity-identity-heading">Identitas kegiatan</h3>
                <p>Berikan judul yang spesifik dan tempatkan kegiatan pada kategori yang tepat.</p>
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="charity-title">
                  Judul charity
                </label>
                <input
                  id="charity-title"
                  type="text"
                  name="title"
                  className={styles.input}
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Contoh: Renovasi Perpustakaan Desa"
                  minLength={5}
                  maxLength={150}
                  required
                />
                {fieldErrors.title && <span className={styles.fieldError}>{fieldErrors.title}</span>}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="charity-category">
                  Kategori
                </label>
                <select
                  id="charity-category"
                  name="category"
                  className={styles.select}
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className={styles.formSection} aria-labelledby="charity-target-heading">
            <div className={styles.sectionHeader}>
              <span>02</span>
              <div>
                <h3 id="charity-target-heading">Target dan tenggat</h3>
                <p>Tetapkan kebutuhan dana yang realistis serta batas waktu yang dapat dijelaskan.</p>
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="charity-target">
                  Target donasi
                </label>
                <div className={styles.amountInput}>
                  <span>Rp</span>
                  <input
                    id="charity-target"
                    type="text"
                    inputMode="numeric"
                    name="target_donation"
                    className={styles.input}
                    value={form.target_donation}
                    onChange={handleChange}
                    placeholder="Minimal 100.000"
                    required
                  />
                </div>
                {fieldErrors.target_donation && (
                  <span className={styles.fieldError}>{fieldErrors.target_donation}</span>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="charity-deadline">
                  Tenggat waktu
                </label>
                <input
                  id="charity-deadline"
                  type="date"
                  name="deadline"
                  className={styles.input}
                  value={form.deadline}
                  min={isEdit ? undefined : todayISO()}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.deadline && <span className={styles.fieldError}>{fieldErrors.deadline}</span>}
              </div>
            </div>
          </section>

          <section className={styles.formSection} aria-labelledby="charity-story-heading">
            <div className={styles.sectionHeader}>
              <span>03</span>
              <div>
                <h3 id="charity-story-heading">Cerita dan visual</h3>
                <p>Jelaskan kebutuhan, penerima manfaat, dan rencana penggunaan dana secara konkret.</p>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="charity-description">
                Deskripsi kegiatan
              </label>
              <textarea
                id="charity-description"
                name="description"
                className={styles.textarea}
                value={form.description}
                onChange={handleChange}
                placeholder="Ceritakan kondisi saat ini, bantuan yang dibutuhkan, dan bagaimana dana akan digunakan."
                rows={6}
                minLength={20}
                maxLength={5000}
                required
              />
              <div className={styles.fieldMeta}>
                <span>Minimal 20 karakter</span>
                <span>{form.description.length}/5000</span>
              </div>
              {fieldErrors.description && <span className={styles.fieldError}>{fieldErrors.description}</span>}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="charity-image">
                Visual pendukung <span className={styles.optional}>Opsional</span>
              </label>
              <div className={styles.fileField}>
                <input
                  id="charity-image"
                  type="file"
                  accept={SUPPORTED_IMAGE_TYPES.join(',')}
                  className={styles.fileInput}
                  onChange={handleImageChange}
                  aria-describedby="charity-image-help"
                />
                <label htmlFor="charity-image" className={`${styles.fileLabel} ${image ? styles.fileLabelDone : ''}`}>
                  <ArrowUpTrayIcon aria-hidden="true" />
                  <span className={styles.fileCopy}>
                    <strong>{image ? image.name : isEdit ? 'Ganti visual kegiatan' : 'Unggah visual kegiatan'}</strong>
                    <small id="charity-image-help">
                      {image
                        ? `${formatFileSize(image.size)} · siap diunggah`
                        : isEdit
                          ? 'Kosongkan untuk mempertahankan visual saat ini'
                          : 'JPG, PNG, atau WebP · maksimal 2 MB'}
                    </small>
                  </span>
                  <span className={styles.fileAction}>{image ? 'Ganti' : 'Pilih file'}</span>
                </label>
              </div>
            </div>
          </section>

          <footer className={styles.footer}>
            <p>Pastikan seluruh informasi dapat dipertanggungjawabkan sebelum dikirim.</p>
            <div>
              <button type="button" className={styles.btnCancel} onClick={onClose} disabled={loading}>
                Batal
              </button>
              <button type="submit" className={styles.btnSubmit} disabled={loading}>
                {loading ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Kirim untuk ditinjau'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
