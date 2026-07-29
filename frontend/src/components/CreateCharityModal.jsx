import { useState } from 'react';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/categories';
import { formatNumber } from '../lib/format';
import useModalBehavior from '../hooks/useModalBehavior';
import styles from './CreateCharityModal.module.css';

const todayISO = () => new Date().toISOString().slice(0, 10);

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

    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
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
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.errors ?? {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onOverlayClick}>
      <div className={styles.modal} ref={ref} role="dialog" aria-modal="true" aria-labelledby="charity-modal-title">
        <div className={styles.header}>
          <h2 className={styles.title} id="charity-modal-title">
            {isEdit ? 'Edit Galang Dana' : 'Galang Dana Baru'}
          </h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Tutup">
            &times;
          </button>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formRow}>
            <div className={styles.formGroup} style={{ flex: 2 }}>
              <label className={styles.label} htmlFor="charity-title">
                Judul Charity
              </label>
              <input
                id="charity-title"
                type="text"
                name="title"
                className={styles.input}
                value={form.title}
                onChange={handleChange}
                placeholder="Contoh: Bantuan Pendidikan Anak Desa"
                minLength={5}
                required
              />
              {fieldErrors.title && <span className={styles.fieldError}>{fieldErrors.title}</span>}
            </div>
            <div className={styles.formGroup} style={{ flex: 1 }}>
              <label className={styles.label} htmlFor="charity-category">
                Kategori
              </label>
              <select
                id="charity-category"
                name="category"
                className={styles.input}
                value={form.category}
                onChange={handleChange}
                required
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="charity-target">
                Target Donasi (Rp)
              </label>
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
              {fieldErrors.target_donation && <span className={styles.fieldError}>{fieldErrors.target_donation}</span>}
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="charity-deadline">
                Tenggat Waktu
              </label>
              <input
                id="charity-deadline"
                type="date"
                name="deadline"
                className={styles.input}
                value={form.deadline}
                min={todayISO()}
                onChange={handleChange}
                required
              />
              {fieldErrors.deadline && <span className={styles.fieldError}>{fieldErrors.deadline}</span>}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="charity-description">
              Deskripsi Cerita
            </label>
            <textarea
              id="charity-description"
              name="description"
              className={styles.textarea}
              value={form.description}
              onChange={handleChange}
              placeholder="Ceritakan kebutuhannya dan bagaimana dana akan digunakan (minimal 20 karakter)..."
              rows="4"
              minLength={20}
              required
            />
            {fieldErrors.description && <span className={styles.fieldError}>{fieldErrors.description}</span>}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="charity-image">
              Gambar / Foto (opsional, maks 2MB)
            </label>
            <input
              id="charity-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={styles.fileInput}
              onChange={(event) => setImage(event.target.files[0] ?? null)}
            />
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.btnCancel} onClick={onClose} disabled={loading}>
              Batal
            </button>
            <button type="submit" className={styles.btnSubmit} disabled={loading}>
              {loading ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Galang Dana'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
