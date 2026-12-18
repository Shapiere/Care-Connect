import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Loader2, Minus, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Logo from '../components/Logo';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/cn';
import { ATLAS_VIEWBOX, INDONESIA_PROVINCES } from '../lib/indonesiaGeo';
import { safeInternalRedirect } from '../lib/routing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(password) {
  if (!password) return { label: '', barColor: '', textColor: '', ratio: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Lemah', barColor: '#b91c1c', textColor: '#b91c1c', ratio: 0.2 };
  if (score <= 2) return { label: 'Cukup', barColor: '#b45309', textColor: '#92400e', ratio: 0.4 };
  if (score <= 3) return { label: 'Sedang', barColor: '#0f5466', textColor: '#0f5466', ratio: 0.65 };
  if (score <= 4) return { label: 'Kuat', barColor: '#0d7a5f', textColor: '#085e48', ratio: 0.85 };
  return { label: 'Sangat kuat', barColor: '#085e48', textColor: '#085e48', ratio: 1 };
}

const ROLE_CAPABILITIES = [
  { label: 'Donasi dengan bukti transfer', guest: true, registered: true },
  { label: 'Riwayat dan lihat ulang struk', guest: false, registered: true },
  { label: 'Daftar relawan dan lacak status', guest: false, registered: true },
  { label: 'Ajukan galang dana', guest: false, registered: true },
];

const inputClass =
  'w-full min-h-11 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus:border-verified focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified';

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const rawRedirect = searchParams.get('redirect');
  const redirect = safeInternalRedirect(rawRedirect);
  const loginLink = rawRedirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(form.password);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', global: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Nama lengkap wajib diisi.';
    else if (form.name.trim().length < 3) next.name = 'Nama minimal 3 karakter.';

    if (!form.email.trim()) next.email = 'Email wajib diisi.';
    else if (!EMAIL_REGEX.test(form.email.trim())) {
      next.email = 'Masukkan format email yang valid, misal nama@contoh.id.';
    }

    // Disamakan dengan aturan backend (src/validators/authSchema.js).
    if (!form.password) next.password = 'Kata sandi wajib diisi.';
    else if (form.password.length < 8) next.password = 'Kata sandi minimal 8 karakter.';

    if (!form.confirmPassword) next.confirmPassword = 'Konfirmasi kata sandi wajib diisi.';
    else if (form.password !== form.confirmPassword) next.confirmPassword = 'Kata sandi tidak cocok.';

    return next;
  };

  const focusFirstError = (nextErrors) => {
    if (nextErrors.name) nameRef.current?.focus();
    else if (nextErrors.email) emailRef.current?.focus();
    else if (nextErrors.password) passwordRef.current?.focus();
    else if (nextErrors.confirmPassword) confirmRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError(found);
      return;
    }

    setLoading(true);
    try {
      const { user } = await register(form.name.trim(), form.email.trim(), form.password);
      toast.success(`Akun berhasil dibuat. Selamat datang, ${user.name}.`);
      navigate(redirect, { replace: true });
    } catch (err) {
      const serverErrors = {
        ...(err.errors ?? {}),
        global: err.message || 'Registrasi gagal. Coba periksa isian kamu.',
      };
      setErrors(serverErrors);
      focusFirstError(serverErrors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-12">
      <section
        aria-labelledby="register-title"
        className="flex flex-col justify-between bg-surface px-6 py-6 sm:px-10 lg:col-span-6 lg:px-14 lg:py-8"
      >
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
          >
            <Logo size={30} decorative />
            <span translate="no" className="font-display text-lg font-extrabold tracking-[-0.03em] text-sea">
              CareConnect
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-secondary transition-[color] duration-150 hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div>
            <h1
              id="register-title"
              className="font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-[2rem]"
            >
              Buat akun baru
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Bergabung untuk melacak kontribusi donasi, mendaftar relawan, dan mengajukan kegiatan sosial.
            </p>
          </div>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit} noValidate aria-busy={loading}>
            {errors.global && (
              <div
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
              >
                {errors.global}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-sm font-semibold text-ink">
                Nama lengkap
              </label>
              <input
                ref={nameRef}
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Nama lengkap sesuai identitas…"
                value={form.name}
                onChange={handleChange}
                required
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'register-name-error' : undefined}
                className={cn(inputClass, errors.name && 'border-danger focus:border-danger')}
              />
              {errors.name && (
                <p id="register-name-error" className="text-xs font-medium text-danger">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-sm font-semibold text-ink">
                Email
              </label>
              <input
                ref={emailRef}
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="nama@contoh.id…"
                value={form.email}
                onChange={handleChange}
                required
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'register-email-error' : undefined}
                className={cn(inputClass, errors.email && 'border-danger focus:border-danger')}
              />
              {errors.email && (
                <p id="register-email-error" className="text-xs font-medium text-danger">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="block text-sm font-semibold text-ink">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter…"
                  value={form.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'register-password-error' : 'register-password-hint'}
                  className={cn(inputClass, 'pr-12', errors.password && 'border-danger focus:border-danger')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {form.password ? (
                <div className="space-y-1 pt-1" aria-live="polite">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full w-full origin-left rounded-full transition-[transform,background-color] duration-200 ease-[var(--ease-atlas)]"
                      style={{ transform: `scaleX(${strength.ratio})`, backgroundColor: strength.barColor }}
                    />
                  </div>
                  <p className="text-xs font-semibold" style={{ color: strength.textColor }}>
                    Kekuatan kata sandi: {strength.label}
                  </p>
                </div>
              ) : (
                <p id="register-password-hint" className="text-xs text-ink-muted">
                  Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                </p>
              )}

              {errors.password && (
                <p id="register-password-error" className="text-xs font-medium text-danger">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-confirm-password" className="block text-sm font-semibold text-ink">
                Konfirmasi kata sandi
              </label>
              <div className="relative">
                <input
                  ref={confirmRef}
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi kamu…"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
                  className={cn(inputClass, 'pr-12', errors.confirmPassword && 'border-danger focus:border-danger')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                  aria-pressed={showConfirm}
                  className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p id="register-confirm-error" className="text-xs font-medium text-danger">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={loading} className="mt-2 w-full">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Mendaftarkan…</span>
                </>
              ) : (
                <>
                  <span>Daftar Sekarang</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            Sudah punya akun?{' '}
            <Link
              to={loginLink}
              className="font-semibold text-verified-ink underline hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Masuk di sini
            </Link>
          </p>
        </div>

        <p className="text-xs text-ink-muted">Demonstrasi portofolio lokal tanpa transaksi uang sungguhan.</p>
      </section>

      <aside
        aria-labelledby="register-info-title"
        className="relative flex flex-col justify-center overflow-hidden bg-sea px-6 py-12 text-white sm:px-10 lg:col-span-6 lg:px-14"
      >
        <svg
          viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`}
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-8 w-[135%] max-w-none opacity-20"
        >
          <g fill="#1d5364" stroke="#5aa1b5" strokeWidth="1.2" strokeLinejoin="round">
            {INDONESIA_PROVINCES.map((d, index) => (
              <path key={`reg-map-${index}`} d={d} />
            ))}
          </g>
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-md">
          <h2 id="register-info-title" className="font-display text-2xl font-extrabold tracking-[-0.025em] text-white">
            Perbandingan akses Tamu dan Akun Terdaftar.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-sea-muted">
            Berdonasi tetap terbuka tanpa masuk. Akun terdaftar mencatat riwayat donasi, lampiran struk, pendaftaran
            relawan, serta pengajuan galang dana dalam satu tempat.
          </p>

          <div className="mt-7 overflow-hidden border-y border-sea-line">
            <div className="grid grid-cols-12 items-center gap-2 border-b border-sea-line py-2.5 text-xs font-semibold text-sea-muted">
              <span className="col-span-6">Kemampuan</span>
              <span className="col-span-3 text-center">Tamu</span>
              <span className="col-span-3 text-center text-white">Terdaftar</span>
            </div>

            <ul className="divide-y divide-sea-line/80">
              {ROLE_CAPABILITIES.map((row) => (
                <li key={row.label} className="grid grid-cols-12 items-center gap-2 py-3.5 text-sm">
                  <span className="col-span-6 font-medium text-white">{row.label}</span>
                  <span className="col-span-3 flex justify-center">
                    {row.guest ? (
                      <>
                        <Check className="h-4 w-4 text-verified-light" aria-hidden="true" />
                        <span className="sr-only">Tersedia untuk tamu</span>
                      </>
                    ) : (
                      <>
                        <Minus className="h-4 w-4 text-sea-soft" aria-hidden="true" />
                        <span className="sr-only">Memerlukan akun terdaftar</span>
                      </>
                    )}
                  </span>
                  <span className="col-span-3 flex justify-center">
                    <Check className="h-4 w-4 text-verified-light" aria-hidden="true" />
                    <span className="sr-only">Tersedia untuk akun terdaftar</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 space-y-3">
            <Button asChild variant="outlineLight" size="md" className="w-full">
              <Link to={loginLink}>
                <span>Buka 3 Akun Demo di Halaman Masuk</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>

            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-sea-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-verified-light" aria-hidden="true" />
              <span>
                Registrasi publik selalu membuat peran pengguna standar. Gunakan data fiktif untuk eksplorasi lokal.
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
