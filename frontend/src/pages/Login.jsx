import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import styles from './Auth.module.css';
import { useAuth } from '../hooks/useAuth';
import { safeInternalRedirect } from '../lib/routing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirect = safeInternalRedirect(new URLSearchParams(location.search).get('redirect'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
    if (globalError) setGlobalError('');
    if (success) setSuccess('');
  };

  const validate = () => {
    const newErrors = {};
    if (!form.email.trim()) {
      newErrors.email = 'Email wajib diisi.';
    } else if (!EMAIL_REGEX.test(form.email)) {
      newErrors.email = 'Format email tidak valid.';
    }
    if (!form.password) {
      newErrors.password = 'Password wajib diisi.';
    } else if (form.password.length < 6) {
      newErrors.password = 'Password minimal 6 karakter.';
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const { user } = await login(form.email, form.password);
      setSuccess(`Login berhasil! Selamat datang kembali, ${user.name}.`);
      setTimeout(() => navigate(redirect), 1500);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={`card ${styles.authCard}`}>
        <div className={styles.authHeader}>
          <div className={styles.authLogo}>
            <Logo size={52} />
          </div>
          <h1 className={styles.authTitle}>Selamat Datang Kembali</h1>
          <p className={styles.authSubtitle}>Masuk ke akun CareConnect kamu</p>
          <p className={styles.demoNote}>Demo lokal · gunakan data fiktif untuk mencoba alurnya</p>
        </div>

        <form className={styles.authForm} onSubmit={handleSubmit} noValidate aria-busy={loading}>
          {globalError && (
            <div className={styles.alertError} role="alert">
              {globalError}
            </div>
          )}
          {success && (
            <div className={styles.alertSuccess} role="status">
              {success}
            </div>
          )}

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className={`${styles.formInput} ${errors.email ? styles.inputError : ''}`}
              placeholder="contoh@email.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
            {errors.email && (
              <span id="login-email-error" className={styles.fieldError}>
                {errors.email}
              </span>
            )}
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className={`${styles.formInput} ${errors.password ? styles.inputError : ''}`}
              placeholder="Masukkan password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
            />
            {errors.password && (
              <span id="login-password-error" className={styles.fieldError}>
                {errors.password}
              </span>
            )}
          </div>

          <button type="submit" className={`btn btn-primary ${styles.btnFull}`} disabled={loading}>
            {loading && <span className={styles.spinner} />}
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className={styles.authFooterText}>
          Belum punya akun?{' '}
          <Link to="/register" className={styles.authLink}>
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
