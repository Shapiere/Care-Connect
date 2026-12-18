import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  HeartPulse,
  Home as HomeIcon,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trees,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CreateCharityModal from '../components/CreateCharityModal';
import DonationModal from '../components/DonationModal';
import NusantaraAtlasMap from '../components/NusantaraAtlasMap';
import ProjectCard, { CategoryImageFallback } from '../components/ProjectCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonGroup, SkeletonProjectCard } from '../components/ui/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { CATEGORIES, categoryLabel } from '../lib/categories';
import {
  daysUntil,
  formatNumber,
  formatRupiah,
  formatRupiahShort,
  progressPercent,
  remainingAmount,
} from '../lib/format';
import { queryKeys } from '../lib/queryKeys';
import { getProjectRegion } from '../lib/regions';

const CATEGORY_ICONS = {
  PENDIDIKAN: GraduationCap,
  KESEHATAN: HeartPulse,
  LINGKUNGAN: Trees,
  BENCANA_ALAM: TriangleAlert,
  SOSIAL: Users,
  PANTI_ASUHAN: HomeIcon,
  INFRASTRUKTUR: Building2,
  LAINNYA: Sparkles,
};

const IMPACT_METRICS = [
  { key: 'totalFunds', label: 'Dana terverifikasi', format: formatRupiahShort },
  { key: 'totalDonors', label: 'Donatur tercatat', format: formatNumber },
  { key: 'activeProjects', label: 'Kegiatan tayang', format: formatNumber },
  { key: 'totalVolunteers', label: 'Relawan diterima', format: formatNumber },
];

function HeroDossierSkeleton() {
  return (
    <SkeletonGroup
      label="Memuat kampanye sorotan…"
      className="overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-modal)]"
    >
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-7 w-4/5" />
        <div className="space-y-2 pt-1">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
        <Skeleton className="h-12 w-full rounded-[11px]" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [failedImages, setFailedImages] = useState(() => new Set());
  const [donationTarget, setDonationTarget] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects({ limit: 8 }),
    queryFn: ({ signal }) => api.get('/projects?limit=8', { auth: false, signal }),
  });

  const statsQuery = useQuery({
    queryKey: queryKeys.stats,
    queryFn: ({ signal }) => api.get('/stats', { auth: false, signal }),
  });

  const projects = useMemo(() => projectsQuery.data?.data ?? [], [projectsQuery.data]);
  const stats = statsQuery.data?.data ?? null;

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const item of projects) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [projects]);

  // Prioritaskan kampanye Sumatra / darurat aktif pertama jika ada, atau item pertama dari API.
  const activeIndex = useMemo(() => {
    if (!projects.length) return -1;
    if (selectedProjectId) {
      const idx = projects.findIndex((item) => item.id === selectedProjectId);
      if (idx >= 0) return idx;
    }
    const preferredIdx = projects.findIndex((item) => getProjectRegion(item).key === 'sumatera_barat');
    return preferredIdx >= 0 ? preferredIdx : 0;
  }, [projects, selectedProjectId]);

  const activeProject = activeIndex >= 0 ? projects[activeIndex] : null;
  const activeRegion = activeProject ? getProjectRegion(activeProject) : null;

  // Hindari pengulangan kampanye hero yang sedang aktif di etalase bawah.
  const showcaseProjects = useMemo(() => {
    if (!projects.length) return [];
    if (projects.length === 1) return projects;
    return projects.filter((item) => item.id !== activeProject?.id);
  }, [projects, activeProject?.id]);

  const spotlightProject = showcaseProjects[0] ?? null;
  const gridProjects = showcaseProjects.slice(1, 4);

  const handleHeroSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = heroSearch.trim();
    navigate(trimmed ? `/projects?search=${encodeURIComponent(trimmed)}` : '/projects');
  };

  const handleStepCampaign = (direction) => {
    if (projects.length <= 1 || activeIndex < 0) return;
    const nextIndex = (activeIndex + direction + projects.length) % projects.length;
    setSelectedProjectId(projects[nextIndex].id);
  };

  const handleGalangDana = () => {
    if (user) setShowCreateModal(true);
    else navigate('/login?redirect=%2Fgalang-dana-saya');
  };

  const markImageFailed = (projectId) => {
    setFailedImages((prev) => {
      const next = new Set(prev);
      next.add(projectId);
      return next;
    });
  };

  const activeCollected = Number(activeProject?.current_donation ?? 0);
  const activeTarget = Number(activeProject?.target_donation ?? 0);
  const activePercent = progressPercent(activeCollected, activeTarget);
  const activeRemaining = remainingAmount(activeCollected, activeTarget);
  const activeDaysLeft = daysUntil(activeProject?.deadline);
  const activeIsCompleted = activePercent >= 100;
  const activeIsExpired = activeDaysLeft !== null && activeDaysLeft < 0;
  const activeIsUrgent = !activeIsCompleted && !activeIsExpired && activeDaysLeft !== null && activeDaysLeft <= 30;
  const activeCanDonate = Boolean(activeProject) && !activeIsCompleted && !activeIsExpired;
  const activeImageUrl =
    activeProject && !failedImages.has(activeProject.id) ? projectImageUrl(activeProject.image_url) : null;
  const activeDeadlineLabel =
    activeDaysLeft === null
      ? 'Tanpa tenggat'
      : activeDaysLeft > 0
        ? `${activeDaysLeft} hari lagi`
        : activeDaysLeft === 0
          ? 'Hari terakhir'
          : 'Tenggat berakhir';

  return (
    <div className="bg-canvas">
      <section className="relative overflow-x-clip bg-sea text-white" aria-labelledby="atlas-hero-title">
        <div className="container relative pt-6 pb-0 sm:pt-10 lg:pt-11">
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:items-center lg:gap-8 xl:gap-10">
            <div className="min-w-0 space-y-5 lg:col-span-7 lg:space-y-6 xl:col-span-8">
              <div className="max-w-xl">
                <h1
                  id="atlas-hero-title"
                  className="font-display text-[2.15rem] font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.35rem]"
                >
                  Bantuan terverifikasi lintas Nusantara.
                </h1>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-sea-muted sm:mt-3.5 sm:text-[1.05rem]">
                  Donasi dan aksi relawan lintas kepulauan. Setiap bukti transfer diperiksa admin sebelum masuk progres.
                </p>

                <form
                  onSubmit={handleHeroSearchSubmit}
                  role="search"
                  aria-label="Cari kegiatan atau wilayah"
                  className="mt-4 flex max-w-lg flex-row items-center gap-1.5 rounded-xl bg-surface p-1.5 shadow-[var(--shadow-elevated)] sm:mt-5"
                >
                  <label htmlFor="hero-search-input" className="sr-only">
                    Cari kegiatan atau wilayah
                  </label>
                  <div className="relative flex min-w-0 flex-1 items-center">
                    <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <input
                      id="hero-search-input"
                      name="search"
                      type="search"
                      autoComplete="off"
                      value={heroSearch}
                      onChange={(event) => setHeroSearch(event.target.value)}
                      placeholder="Cari kegiatan atau wilayah…"
                      className="min-h-11 w-full rounded-lg bg-transparent py-2 pr-2 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="md" className="shrink-0 px-4 sm:px-6">
                    Cari
                  </Button>
                </form>
              </div>

              <div>
                <NusantaraAtlasMap
                  projects={projects}
                  activeProject={activeProject}
                  onSelectProject={(project) => setSelectedProjectId(project.id)}
                  loading={projectsQuery.isLoading}
                />
              </div>
            </div>

            <aside className="relative z-10 min-w-0 lg:col-span-5 xl:col-span-4" aria-label="Kampanye lapangan aktif">
              {projectsQuery.isLoading ? (
                <HeroDossierSkeleton />
              ) : projectsQuery.isError ? (
                <div role="alert" className="rounded-2xl border border-sea-line bg-sea-elevated p-6 text-white">
                  <h2 className="font-display text-lg font-bold">Data kampanye belum tersambung</h2>
                  <p className="mt-2 text-sm leading-relaxed text-sea-muted">
                    Periksa koneksi server lalu muat ulang untuk menampilkan peta kampanye terverifikasi.
                  </p>
                  <Button
                    variant="beaconBright"
                    size="md"
                    onClick={() => projectsQuery.refetch()}
                    className="mt-5 w-full"
                  >
                    Muat Ulang Data
                  </Button>
                </div>
              ) : activeProject ? (
                <div className="overflow-hidden rounded-2xl bg-surface text-ink shadow-[var(--shadow-modal)]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeProject.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Link
                        to={`/projects/${activeProject.id}`}
                        className="group relative block aspect-[16/10] w-full overflow-hidden bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified"
                      >
                        {activeImageUrl ? (
                          <img
                            src={activeImageUrl}
                            alt={activeProject.title}
                            width={800}
                            height={500}
                            fetchpriority="high"
                            onError={() => markImageFailed(activeProject.id)}
                            className="h-full w-full object-cover transition-[transform] duration-300 ease-[var(--ease-atlas)] group-hover:scale-[1.02]"
                          />
                        ) : (
                          <CategoryImageFallback category={activeProject.category} label={activeProject.title} />
                        )}

                        {(activeIsCompleted || activeIsUrgent) && (
                          <div className="pointer-events-none absolute top-3 right-3">
                            {activeIsCompleted ? (
                              <Badge variant="verified" className="border-transparent bg-verified text-white">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Tercapai
                              </Badge>
                            ) : (
                              <Badge variant="urgent">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {activeDaysLeft === 0 ? 'Hari terakhir' : `${activeDaysLeft} hari lagi`}
                              </Badge>
                            )}
                          </div>
                        )}
                      </Link>

                      <div className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate font-semibold text-sea">{activeRegion?.label}</span>
                            <span className="h-3 w-px shrink-0 bg-border-strong" aria-hidden="true" />
                            <span className="font-mono text-ink-muted tabular-nums">{activeRegion?.coords}</span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-verified-ink">
                            <ShieldCheck className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
                            <span>Terverifikasi</span>
                          </span>
                        </div>

                        <h2 className="mt-2.5 font-display text-xl font-bold leading-snug tracking-[-0.02em] text-ink">
                          <Link
                            to={`/projects/${activeProject.id}`}
                            className="line-clamp-2 transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                          >
                            {activeProject.title}
                          </Link>
                        </h2>

                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                          {activeProject.description}
                        </p>

                        <div className="mt-4 space-y-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-mono text-xl font-bold tracking-[-0.02em] text-ink tabular-nums">
                              {formatRupiah(activeCollected)}
                            </span>
                            <span className="font-mono text-sm font-bold text-verified-ink tabular-nums">
                              {activePercent}%
                            </span>
                          </div>

                          <div
                            className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
                            role="progressbar"
                            aria-valuenow={activePercent}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Progres donasi ${activeProject.title}`}
                          >
                            <div
                              className="h-full w-full origin-left rounded-full bg-verified transition-[transform] duration-300 ease-[var(--ease-atlas)]"
                              style={{ transform: `scaleX(${activePercent / 100})` }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                            <span>
                              Target{' '}
                              <span className="font-mono font-semibold text-ink-secondary tabular-nums">
                                {formatRupiah(activeTarget)}
                              </span>
                            </span>
                            {activeIsUrgent ? (
                              <span>
                                Kurang{' '}
                                <span className="font-mono font-semibold text-ink-secondary tabular-nums">
                                  {formatRupiahShort(activeRemaining)}
                                </span>
                              </span>
                            ) : (
                              <span className="font-medium tabular-nums">{activeDeadlineLabel}</span>
                            )}
                          </div>
                        </div>

                        <div className="mt-5">
                          <Button
                            variant={activeCanDonate ? 'beaconBright' : 'outline'}
                            size="lg"
                            disabled={!activeCanDonate}
                            onClick={() => setDonationTarget(activeProject)}
                            className="w-full focus-visible:outline-sea"
                          >
                            {activeIsCompleted
                              ? 'Target Tercapai'
                              : activeIsExpired
                                ? 'Batas Waktu Berakhir'
                                : 'Donasi Sekarang'}
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between gap-3 border-t border-border bg-canvas/70 px-5 py-2.5 sm:px-6">
                    <Link
                      to={`/projects/${activeProject.id}`}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sea transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                    >
                      <span>Detail kampanye</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    {projects.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepCampaign(-1)}
                          aria-label="Kampanye sebelumnya"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-ink transition-[background-color,border-color] duration-150 hover:border-sea hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span
                          className="min-w-[3.25rem] text-center text-xs font-semibold text-ink-secondary tabular-nums"
                          aria-live="polite"
                        >
                          {activeIndex + 1} / {projects.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepCampaign(1)}
                          aria-label="Kampanye berikutnya"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong bg-surface text-ink transition-[background-color,border-color] duration-150 hover:border-sea hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-sea-line bg-sea-elevated p-6 text-white">
                  <h2 className="font-display text-lg font-bold">Belum ada kampanye aktif</h2>
                  <p className="mt-2 text-sm text-sea-muted">
                    Ajukan kegiatan sosial pertamamu agar dapat ditinjau admin dan tayang di peta Nusantara.
                  </p>
                  <Button variant="beaconBright" size="md" onClick={handleGalangDana} className="mt-5 w-full">
                    Ajukan Galang Dana
                  </Button>
                </div>
              )}
            </aside>
          </div>

          <div className="mt-8 border-t border-sea-line py-5 sm:mt-10 sm:py-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2.5 text-sm font-medium text-sea-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-verified-light" aria-hidden="true" />
                <span>Terverifikasi langsung dari basis data</span>
              </div>

              {statsQuery.isError ? (
                <div className="flex items-center gap-3 text-sm text-sea-muted" role="status">
                  <span>Statistik belum dapat dimuat.</span>
                  <button
                    type="button"
                    onClick={() => statsQuery.refetch()}
                    className="font-semibold text-verified-light underline hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                  >
                    Muat ulang
                  </button>
                </div>
              ) : (
                <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:gap-x-10">
                  {IMPACT_METRICS.map(({ key, label, format }) => (
                    <div key={key} className="min-w-0">
                      <dt className="text-xs font-medium text-sea-muted">{label}</dt>
                      <dd className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-white tabular-nums sm:text-2xl">
                        {statsQuery.isLoading ? (
                          <Skeleton className="h-7 w-24 bg-sea-elevated" />
                        ) : stats ? (
                          format(stats[key])
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-surface py-12 sm:py-14" aria-labelledby="categories-heading">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="categories-heading"
                className="font-display text-2xl font-bold tracking-[-0.02em] text-ink sm:text-[1.65rem]"
              >
                Indeks bidang kegiatan
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Telusuri kebutuhan lapangan berdasarkan fokus penanganan di seluruh wilayah.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-sea transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              <span>Buka direktori lengkap</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 border-t border-l border-border sm:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.value] ?? Sparkles;
              const count = categoryCounts[cat.value] ?? 0;
              return (
                <Link
                  key={cat.value}
                  to={`/projects?category=${cat.value}`}
                  className="group flex flex-col justify-between gap-5 border-r border-b border-border bg-surface p-4 transition-[background-color] duration-150 ease-[var(--ease-atlas)] hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon
                      className="h-4 w-4 text-ink-muted transition-[color] duration-150 group-hover:text-verified"
                      aria-hidden="true"
                    />
                    <ArrowUpRight
                      className="h-4 w-4 text-ink-muted/60 transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sea"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold leading-snug tracking-[-0.015em] text-ink group-hover:text-sea">
                      {categoryLabel(cat.value)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-ink-muted tabular-nums">
                      {count > 0 ? `${formatNumber(count)} kegiatan aktif` : 'Lihat arsip bidang'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20" aria-labelledby="campaigns-showcase-heading">
        <div className="container">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h2
                id="campaigns-showcase-heading"
                className="font-display text-2xl font-extrabold tracking-[-0.025em] text-ink sm:text-3xl"
              >
                Kampanye yang membutuhkan dukungan
              </h2>
              <p className="mt-2 text-base leading-relaxed text-ink-secondary">
                Pilih kegiatan yang paling dekat dengan kepedulianmu. Setiap nominal baru dihitung setelah bukti
                transfer dinyatakan valid.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="outline" size="md" onClick={handleGalangDana}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ajukan Galang Dana
              </Button>
              <Button asChild variant="ghost" size="md">
                <Link to="/projects">
                  <span>Lihat Semua</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-8">
            {projectsQuery.isLoading ? (
              <SkeletonGroup label="Memuat daftar kampanye…" className="space-y-6">
                <SkeletonProjectCard variant="spotlight" />
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }, (_, idx) => (
                    <SkeletonProjectCard key={idx} />
                  ))}
                </div>
              </SkeletonGroup>
            ) : projectsQuery.isError ? (
              <EmptyState
                tone="error"
                title="Data kampanye belum tersambung"
                description="Periksa koneksi jaringan lalu coba muat ulang daftar kampanye."
                action={
                  <Button variant="primary" onClick={() => projectsQuery.refetch()}>
                    Coba Lagi
                  </Button>
                }
              />
            ) : showcaseProjects.length === 0 ? (
              <EmptyState
                title="Belum ada kampanye aktif saat ini"
                description="Mulai penggalangan dana sosial agar dapat ditinjau oleh tim admin CareConnect."
                action={
                  <Button variant="primary" onClick={handleGalangDana}>
                    Ajukan Galang Dana
                  </Button>
                }
              />
            ) : (
              <div className="space-y-6">
                {spotlightProject && <ProjectCard project={spotlightProject} variant="spotlight" />}

                {gridProjects.length > 0 && (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {gridProjects.map((project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-14 sm:py-16" aria-labelledby="closing-cta-heading">
        <div className="container">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2
                id="closing-cta-heading"
                className="font-display text-2xl font-extrabold leading-tight tracking-[-0.025em] text-ink sm:text-3xl"
              >
                Terlibat langsung melalui donasi, relawan, atau penggalangan dana.
              </h2>
              <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-ink-secondary">
                Setiap peran berjalan pada jalur status yang dapat diperiksa, dari pengajuan kegiatan hingga verifikasi
                bukti dan rekalkulasi saldo di server.
              </p>
            </div>

            <div className="divide-y divide-border border-y border-border lg:col-span-7">
              <Link
                to="/projects"
                className="group flex items-center justify-between gap-4 py-5 transition-[color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold tracking-[-0.015em] text-ink group-hover:text-verified-ink">
                    Jelajahi Kegiatan Terverifikasi
                  </p>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Pilih kampanye aktif lintas provinsi dan kirim donasi disertai bukti transfer.
                  </p>
                </div>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-ink-muted transition-[color,transform] duration-150 group-hover:translate-x-1 group-hover:text-sea"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/relawan"
                className="group flex items-center justify-between gap-4 py-5 transition-[color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold tracking-[-0.015em] text-ink group-hover:text-verified-ink">
                    Daftar Relawan Lapangan
                  </p>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Lihat daftar relawan publik pada tiap kegiatan dan ajukan partisipasi langsung.
                  </p>
                </div>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-ink-muted transition-[color,transform] duration-150 group-hover:translate-x-1 group-hover:text-sea"
                  aria-hidden="true"
                />
              </Link>

              <button
                type="button"
                onClick={handleGalangDana}
                className="group flex w-full items-center justify-between gap-4 py-5 text-left transition-[color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold tracking-[-0.015em] text-ink group-hover:text-verified-ink">
                    Ajukan Galang Dana
                  </p>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Kirim usulan kegiatan sosial untuk ditinjau admin sebelum dibuka ke publik.
                  </p>
                </div>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-ink-muted transition-[color,transform] duration-150 group-hover:translate-x-1 group-hover:text-sea"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </section>

      {donationTarget && (
        <DonationModal
          open={Boolean(donationTarget)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setDonationTarget(null);
          }}
          projectId={donationTarget.id}
          projectTitle={donationTarget.title}
          onClose={() => setDonationTarget(null)}
        />
      )}

      {showCreateModal && (
        <CreateCharityModal
          open={showCreateModal}
          onOpenChange={setShowCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
}
