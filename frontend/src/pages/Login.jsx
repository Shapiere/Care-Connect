import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Logo from '../components/Logo';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/cn';
import { ATLAS_VIEWBOX, INDONESIA_PROVINCES } from '../lib/indonesiaGeo';
import { safeInternalRedirect } from '../lib/routing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEMO_ACCOUNTS = [
  {
    name: 'Admin CareConnect',
    role: 'Admin',
    email: 'admin@careconnect.id',
    password: 'admin123',
    note: 'Tinjau pengajuan, verifikasi bukti donasi, dan kelola relawan.',
  },
  {
    name: 'Budi Santoso',
    role: 'Pengguna',
    email: 'budi@example.com',
    password: 'user1234',
    note: 'Memiliki riwayat donasi, relawan aktif, dan kampanye sendiri.',
  },
  {
    name: 'Siti Rahayu',
    role: 'Pengguna',
    email: 'siti@example.com',
    password: 'user1234',
    note: 'Memiliki donasi terverifikasi serta pengajuan kampanye tertunda.',
  },
];

const inputClass =
  'w-full min-h-11 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus:border-verified focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const rawRedirect = searchParams.get('redirect');
  const redirect = safeInternalRedirect(rawRedirect);
  const registerLink = rawRedirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register';

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const submitRef = useRef(null);

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (globalError) setGlobalError('');
  };

  const handleAutofillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setErrors({});
    setGlobalError('');
    toast.info(`Kredensial ${account.name} diisikan ke formulir.`);
    submitRef.current?.focus();
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Masukkan format email yang valid, misal nama@contoh.id.';
    }
    if (!form.password) {
      nextErrors.password = 'Kata sandi wajib diisi.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Kata sandi minimal 6 karakter.';
    }
    return nextErrors;
  };

  const focusFirstError = (nextErrors) => {
    if (nextErrors.email) emailRef.current?.focus();
    else if (nextErrors.password) passwordRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    setLoading(true);
    setGlobalError('');
    try {
      const { user } = await login(form.email.trim(), form.password);
      toast.success(`Selamat datang kembali, ${user.name}.`);
      navigate(redirect, { replace: true });
    } catch (err) {
      setGlobalError(err.message || 'Gagal masuk. Periksa kembali email dan kata sandi kamu.');
      emailRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-12">
      <section
        aria-labelledby="login-title"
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
              id="login-title"
              className="font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-[2rem]"
            >
              Masuk ke akun kamu
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Pantau riwayat donasi terverifikasi, kelola galang dana, dan akses panel relawan.
            </p>
          </div>

          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate aria-busy={loading}>
            {globalError && (
              <div
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
              >
                {globalError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
                Email
              </label>
              <input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="nama@contoh.id…"
                value={form.email}
                onChange={handleChange}
                required
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                className={cn(inputClass, errors.email && 'border-danger focus:border-danger')}
              />
              {errors.email && (
                <p id="login-email-error" className="text-xs font-medium text-danger">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi…"
                  value={form.password}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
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
              {errors.password && (
                <p id="login-password-error" className="text-xs font-medium text-danger">
                  {errors.password}
                </p>
              )}
            </div>

            <Button ref={submitRef} type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memproses…</span>
                </>
              ) : (
                <>
                  <span>Masuk</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            Belum punya akun?{' '}
            <Link
              to={registerLink}
              className="font-semibold text-verified-ink underline hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>

        <p className="text-xs text-ink-muted">Demonstrasi portofolio lokal tanpa transaksi uang sungguhan.</p>
      </section>

      <aside
        aria-labelledby="demo-access-title"
        className="relative flex flex-col justify-center overflow-hidden bg-sea px-6 py-12 text-white sm:px-10 lg:col-span-6 lg:px-14"
      >
        <svg
          viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`}
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-8 w-[135%] max-w-none opacity-20"
        >
          <g fill="#1d5364" stroke="#5aa1b5" strokeWidth="1.2" strokeLinejoin="round">
            {INDONESIA_PROVINCES.map((d, index) => (
              <path key={`auth-map-${index}`} d={d} />
            ))}
          </g>
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-md">
          <h2 id="demo-access-title" className="font-display text-2xl font-extrabold tracking-[-0.025em] text-white">
            Akses Cepat Demo Lokal
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-sea-muted">
            Pilih salah satu akun contoh di bawah untuk mengisi email dan kata sandi secara otomatis lalu uji seluruh
            alur peran.
          </p>

          <div className="mt-7 divide-y divide-sea-line border-y border-sea-line">
            {DEMO_ACCOUNTS.map((account) => {
              const isSelected = form.email === account.email;
              return (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => handleAutofillDemo(account)}
                  aria-pressed={isSelected}
                  className={cn(
                    'group -mx-3.5 flex w-[calc(100%+1.75rem)] items-start justify-between gap-4 rounded-xl px-3.5 py-4 text-left transition-[background-color] duration-150 ease-[var(--ease-atlas)]',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright',
                    isSelected ? 'bg-sea-elevated/90' : 'hover:bg-sea-elevated/50',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-white">{account.name}</span>
                      <Badge
                        variant={account.role === 'Admin' ? 'verified' : 'neutral'}
                        className={
                          account.role === 'Admin'
                            ? 'border-verified-light/40 bg-verified/30 text-verified-light'
                            : 'border-sea-border bg-sea-elevated text-sea-muted'
                        }
                      >
                        {account.role}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-sea-muted">{account.email}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-sea-muted">{account.note}</p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs',
                      isSelected
                        ? 'border-beacon-bright bg-beacon-bright text-sea'
                        : 'border-sea-border text-sea-muted group-hover:border-verified-light group-hover:text-white',
                    )}
                  >
                    {isSelected ? <Check className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-start gap-2.5 text-xs leading-relaxed text-sea-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-verified-light" aria-hidden="true" />
            <span>Seluruh akun, kampanye, dan transaksi pada lingkungan ini bersifat fiktif untuk demonstrasi.</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
