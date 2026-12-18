import { ChevronDown, FolderHeart, LogOut, Menu, ReceiptText, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/cn';
import Logo from './Logo';
import NotificationDropdown from './NotificationDropdown';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/DropdownMenu';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from './ui/Sheet';

const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/projects', label: 'Kegiatan' },
  { to: '/relawan', label: 'Relawan' },
  { to: '/about', label: 'Tentang' },
];

function getInitials(name) {
  if (!name) return 'CC';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const [scrolled, setScrolled] = useState(() => (typeof window !== 'undefined' ? window.scrollY >= 24 : false));

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isHome) {
      setScrolled(true);
      return undefined;
    }

    const updateScroll = () => setScrolled(window.scrollY >= 24);
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [isHome]);

  const isDarkHeader = isHome && !scrolled;

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname === path || location.pathname.startsWith(`${path}/`);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    toast.success('Kamu telah keluar dari akun.');
    navigate('/');
  };

  const firstName = user?.name?.trim().split(/\s+/)[0] ?? '';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-[background-color,border-color,color] duration-200 ease-[var(--ease-atlas)]',
        isDarkHeader ? 'border-sea-line/50 bg-sea text-white' : 'border-border bg-surface/95 text-ink backdrop-blur-md',
      )}
    >
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          className={cn(
            'inline-flex shrink-0 items-center gap-2.5 rounded-lg py-1',
            isDarkHeader
              ? 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright'
              : 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
          )}
        >
          <Logo size={32} variant={isDarkHeader ? 'light' : 'default'} decorative />
          <span
            translate="no"
            className={cn(
              'font-display text-lg font-extrabold tracking-[-0.03em] transition-[color] duration-200',
              isDarkHeader ? 'text-white' : 'text-sea',
            )}
          >
            CareConnect
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex min-h-10 items-center rounded-lg px-3.5 py-2 text-sm font-semibold',
                  'transition-[color,background-color] duration-150 ease-[var(--ease-atlas)]',
                  isDarkHeader
                    ? cn(
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright',
                        active ? 'text-white' : 'text-sea-muted hover:bg-sea-elevated hover:text-white',
                      )
                    : cn(
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                        active ? 'text-sea' : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                      ),
                )}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      'absolute right-3 bottom-0.5 left-3 h-0.5 rounded-full',
                      isDarkHeader ? 'bg-verified-light' : 'bg-verified',
                    )}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  aria-current={isActive('/admin') ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold',
                    'transition-[background-color,border-color,color] duration-150 ease-[var(--ease-atlas)]',
                    isDarkHeader
                      ? cn(
                          'border-sea-border bg-sea-elevated text-white hover:border-verified-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright',
                        )
                      : isActive('/admin')
                        ? 'border-verified/30 bg-verified-soft text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified'
                        : 'border-border-strong bg-surface text-sea hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                  )}
                >
                  <ShieldCheck
                    className={cn('h-4 w-4', isDarkHeader ? 'text-verified-light' : 'text-verified')}
                    aria-hidden="true"
                  />
                  Admin
                </Link>
              )}

              <NotificationDropdown tone={isDarkHeader ? 'dark' : 'light'} />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'inline-flex min-h-10 items-center gap-2.5 rounded-full border py-1 pr-3 pl-1 text-sm font-semibold',
                      'transition-[background-color,border-color,color] duration-150 ease-[var(--ease-atlas)]',
                      isDarkHeader
                        ? 'border-sea-border bg-sea-elevated text-white hover:border-verified-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright'
                        : 'border-border bg-surface text-ink hover:border-border-strong hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                    )}
                    aria-label={`Menu akun ${user.name}`}
                  >
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white',
                        isAdmin ? 'bg-verified' : 'bg-sea',
                      )}
                      aria-hidden="true"
                    >
                      {getInitials(user.name)}
                    </span>
                    <span className="max-w-[120px] truncate">{firstName}</span>
                    <ChevronDown
                      className={cn('h-4 w-4', isDarkHeader ? 'text-sea-muted' : 'text-ink-muted')}
                      aria-hidden="true"
                    />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-ink">{user.name}</p>
                        <p className="truncate text-xs text-ink-muted">{user.email}</p>
                      </div>
                      <Badge variant={isAdmin ? 'sea' : 'neutral'}>{isAdmin ? 'Admin' : 'Akun'}</Badge>
                    </div>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link to="/riwayat-donasi">
                        <ReceiptText className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                        Riwayat Donasi
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/galang-dana-saya">
                        <FolderHeart className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                        Galang Dana Saya
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link to="/admin">
                          <ShieldCheck className="h-4 w-4 text-verified-ink" aria-hidden="true" />
                          Panel Admin
                        </Link>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuGroup>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onSelect={handleLogout}
                    className="text-danger focus:bg-danger-soft focus:text-danger"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                asChild
                variant={isDarkHeader ? 'outlineLight' : 'ghost'}
                size="sm"
                className={isDarkHeader ? 'border-transparent hover:border-sea-border' : undefined}
              >
                <Link to="/login">Masuk</Link>
              </Button>
              <Button asChild variant={isDarkHeader ? 'beaconBright' : 'primary'} size="sm">
                <Link to="/register">Daftar</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          {user && <NotificationDropdown tone={isDarkHeader ? 'dark' : 'light'} />}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? 'mobile-nav-drawer' : undefined}
            className={
              isDarkHeader
                ? 'text-white hover:bg-sea-elevated hover:text-white focus-visible:outline-beacon-bright'
                : undefined
            }
          >
            <Menu className={cn('h-5 w-5', isDarkHeader ? 'text-white' : 'text-sea')} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent id="mobile-nav-drawer" side="right" size="sm">
          <SheetHeader>
            <div className="flex items-center gap-2.5">
              <Logo size={28} decorative />
              <SheetTitle translate="no">CareConnect</SheetTitle>
            </div>
            <SheetDescription className="sr-only">Menu navigasi utama CareConnect</SheetDescription>
          </SheetHeader>

          <SheetBody className="flex flex-col gap-6">
            <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex min-h-11 items-center rounded-xl px-3.5 text-base font-semibold',
                      'transition-[background-color,color] duration-150',
                      active ? 'bg-verified-soft text-verified-ink' : 'text-ink hover:bg-surface-subtle',
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {user && (
              <div className="space-y-3 border-t border-border pt-5">
                <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
                  <span
                    className={cn(
                      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white',
                      isAdmin ? 'bg-verified' : 'bg-sea',
                    )}
                    aria-hidden="true"
                  >
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  </div>
                  <Badge variant={isAdmin ? 'sea' : 'neutral'}>{isAdmin ? 'Admin' : 'Akun'}</Badge>
                </div>

                <div className="flex flex-col gap-1">
                  <Link
                    to="/riwayat-donasi"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold',
                      isActive('/riwayat-donasi')
                        ? 'bg-verified-soft text-verified-ink'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                    )}
                  >
                    <ReceiptText className="h-4 w-4" aria-hidden="true" />
                    Riwayat Donasi
                  </Link>
                  <Link
                    to="/galang-dana-saya"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold',
                      isActive('/galang-dana-saya')
                        ? 'bg-verified-soft text-verified-ink'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                    )}
                  >
                    <FolderHeart className="h-4 w-4" aria-hidden="true" />
                    Galang Dana Saya
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold',
                        isActive('/admin')
                          ? 'bg-verified-soft text-verified-ink'
                          : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                      )}
                    >
                      <ShieldCheck className="h-4 w-4 text-verified-ink" aria-hidden="true" />
                      Panel Admin
                    </Link>
                  )}
                </div>
              </div>
            )}
          </SheetBody>

          <SheetFooter className="flex-col items-stretch bg-surface">
            {user ? (
              <Button variant="outline" className="w-full text-danger hover:bg-danger-soft" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                  <Link to="/login">Masuk</Link>
                </Button>
                <Button asChild variant="primary" onClick={() => setMobileOpen(false)}>
                  <Link to="/register">Daftar</Link>
                </Button>
              </div>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </header>
  );
}

export default Navbar;
