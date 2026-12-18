import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Logo from './Logo';

function Footer({ variant = 'editorial' }) {
  const { user, isAdmin } = useAuth();

  if (variant === 'utility') {
    return (
      <footer className="border-t border-border bg-canvas py-4 text-xs text-ink-muted">
        <div className="container flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span translate="no" className="font-display font-bold text-ink">
              CareConnect
            </span>
            <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
            <span>Simulasi portofolio lokal</span>
          </div>

          <nav className="flex flex-wrap items-center gap-5" aria-label="Tautan ringkas">
            <Link
              to="/"
              className="font-medium text-ink-secondary transition-[color] duration-150 hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Beranda
            </Link>
            <Link
              to="/projects"
              className="font-medium text-ink-secondary transition-[color] duration-150 hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Kegiatan
            </Link>
            <Link
              to="/about"
              className="font-medium text-ink-secondary transition-[color] duration-150 hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Tentang
            </Link>
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-sea-line bg-sea text-white">
      <div className="container py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Link
              to="/"
              className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
            >
              <Logo size={36} variant="light" decorative />
              <span translate="no" className="font-display text-xl font-extrabold tracking-[-0.03em] text-white">
                CareConnect
              </span>
            </Link>

            <p className="max-w-md text-sm leading-relaxed text-sea-muted">
              Platform donasi dan relawan Nusantara yang menempatkan verifikasi sebagai inti. Setiap kegiatan ditinjau
              admin sebelum tayang, dan progres dihitung ulang hanya dari bukti transfer yang dinyatakan valid.
            </p>

            <p className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs text-sea-soft tabular-nums">
              <span>6°LU–11°LS</span>
              <span>95°BT–141°BT</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 lg:col-span-6 lg:justify-self-end lg:gap-16">
            <div className="space-y-3">
              <h2 className="font-display text-sm font-bold text-white">Platform</h2>
              <ul className="space-y-2.5 text-sm text-sea-muted">
                <li>
                  <Link
                    to="/projects"
                    className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Semua Kegiatan
                  </Link>
                </li>
                <li>
                  <Link
                    to="/relawan"
                    className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Jadi Relawan
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Tentang CareConnect
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-sm font-bold text-white">Akun</h2>
              <ul className="space-y-2.5 text-sm text-sea-muted">
                {!user && (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                      >
                        Masuk
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                      >
                        Daftar Akun
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link
                    to="/riwayat-donasi"
                    className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Riwayat Donasi
                  </Link>
                </li>
                <li>
                  <Link
                    to="/galang-dana-saya"
                    className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Galang Dana Saya
                  </Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link
                      to="/admin"
                      className="transition-[color] duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                    >
                      Panel Admin
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-sea-line pt-6 text-xs leading-relaxed text-sea-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            Demonstrasi portofolio lokal. Seluruh kampanye, rekening simulasi, dan bukti transfer bersifat fiktif, bukan
            penggalangan dana sungguhan.
          </p>
          <p translate="no" className="shrink-0 text-xs font-medium text-sea-soft">
            CareConnect
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
