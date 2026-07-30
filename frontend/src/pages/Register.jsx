import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { safeInternalRedirect } from '../lib/routing';
import styles from './Auth.module.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '', width: '0%' };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: 'Lemah', color: '#ef4444', width: '20%' };
  if (score <= 2) return { score, label: 'Cukup', color: '#f59e0b', width: '40%' };
  if (score <= 3) return { score, label: 'Sedang', color: '#3b82f6', width: '60%' };
  if (score <= 4) return { score, label: 'Kuat', color: '#10b981', width: '80%' };
  return { score, label: 'Sangat Kuat', color: '#059669', width: '100%' };
}

function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();
  const redirect = safeInternalRedirect(new URLSearchParams(location.search).get('redirect'));

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(form.password);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', global: '' }));
    if (success) setSuccess('');
  };

  const validate = () => {
    const next = {};

    if (!form.name.trim()) next.name = 'Nama lengkap wajib diisi.';
    else if (form.name.trim().length < 3) next.name = 'Nama minimal 3 karakter.';

    if (!form.email.trim()) next.email = 'Email wajib diisi.';
    else if (!EMAIL_REGEX.test(form.email)) next.email = 'Format email tidak valid.';

    // Disamakan dengan aturan backend (src/validators/authSchema.js).
    if (!form.password) next.password = 'Password wajib diisi.';
    else if (form.password.length < 8) next.password = 'Password minimal 8 karakter.';

    if (!form.confirmPassword) next.confirmPassword = 'Konfirmasi password wajib diisi.';
    else if (form.password !== form.confirmPassword) next.confirmPassword = 'Password tidak cocok.';

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      setSuccess('Registrasi berhasil! Mengalihkan...');
      setTimeout(() => navigate(redirect), 1200);
    } catch (err) {
      setLoading(false);
      setErrors({ ...(err.errors ?? {}), global: err.message });
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={`card ${styles.authCard}`}>
        <div className={styles.authHeader}>
          <div className={styles.authLogo}>
            <Logo size={52} />
          </div>
          <h1 className={styles.authTitle}>Buat Akun Baru</h1>
          <p className={styles.authSubtitle}>Bergabung dan mulai berbagi kebaikan</p>
          <p className={styles.demoNote}>Demo lokal · akun ini hanya untuk eksplorasi portofolio</p>
        </div>

        <form className={styles.authForm} onSubmit={handleSubmit} noValidate aria-busy={loading}>
          {errors.global && (
            <div className={styles.alertError} role="alert">
              {errors.global}
            </div>
          )}
          {success && (
            <div className={styles.alertSuccess} role="status">
              {success}
            </div>
          )}

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="name">
              Nama Lengkap
            </label>
            <input
              id="name"
              name="name"
              type="text"
              className={`${styles.formInput} ${errors.name ? styles.inputError : ''}`}
              placeholder="Nama lengkap kamu"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'register-name-error' : undefined}
            />
            {errors.name && (
              <span id="register-name-error" className={styles.fieldError}>
                {errors.name}
              </span>
            )}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="reg-email">
              Email
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className={`${styles.formInput} ${errors.email ? styles.inputError : ''}`}
              placeholder="contoh@email.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
            />
            {errors.email && (
              <span id="register-email-error" className={styles.fieldError}>
                {errors.email}
              </span>
            )}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              name="password"
              type="password"
              className={`${styles.formInput} ${errors.password ? styles.inputError : ''}`}
              placeholder="Minimal 8 karakter"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'register-password-error' : undefined}
            />
            {form.password && (
              <div className={styles.passwordStrength}>
                <div className={styles.strengthBar}>
                  <div
                    className={styles.strengthFill}
                    style={{ width: strength.width, backgroundColor: strength.color }}
                  />
                </div>
                <span className={styles.strengthText} style={{ color: strength.color }}>
                  Kekuatan: {strength.label}
                </span>
              </div>
            )}
            {errors.password && (
              <span id="register-password-error" className={styles.fieldError}>
                {errors.password}
              </span>
            )}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="confirmPassword">
              Konfirmasi Password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              className={`${styles.formInput} ${errors.confirmPassword ? styles.inputError : ''}`}
              placeholder="Ulangi password kamu"
              value={form.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              required
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'register-confirm-password-error' : undefined}
            />
            {errors.confirmPassword && (
              <span id="register-confirm-password-error" className={styles.fieldError}>
                {errors.confirmPassword}
              </span>
            )}
          </div>

          {/*
            Dropdown "Daftar Sebagai: User / Admin" dihapus dari sini.
            Form registrasi publik tidak boleh bisa menentukan role — backend pun
            sekarang mengabaikan field `role` yang dikirim client. Akun admin
            hanya dibuat lewat seed database.
          */}

          <button type="submit" className={`btn btn-primary ${styles.btnFull}`} disabled={loading}>
            {loading && <span className={styles.spinner} />}
            {loading ? 'Memproses...' : 'Daftar Sekarang'}
          </button>
        </form>

        <p className={styles.authFooterText}>
          Sudah punya akun?{' '}
          <Link to="/login" className={styles.authLink}>
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
