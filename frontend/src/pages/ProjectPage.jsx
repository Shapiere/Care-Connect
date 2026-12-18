import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import CreateCharityModal from '../components/CreateCharityModal';
import ProjectCard from '../components/ProjectCard';
import { Button } from '../components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/DropdownMenu';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonGroup, SkeletonProjectCard } from '../components/ui/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/categories';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'ending_soon', label: 'Tenggat Terdekat' },
  { value: 'most_funded', label: 'Dana Terbanyak' },
];

const VALID_SORTS = new Set(SORT_OPTIONS.map((item) => item.value));
const VALID_CATEGORIES = new Set(CATEGORIES.map((item) => item.value));
const SKELETON_SLOTS = Array.from({ length: 6 }, (_, index) => index);

export default function ProjectPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const directoryTopRef = useRef(null);

  const urlSearch = searchParams.get('search')?.trim() ?? '';
  const rawCategory = searchParams.get('category') ?? '';
  const urlCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : '';
  const rawSort = searchParams.get('sort') ?? 'newest';
  const urlSort = VALID_SORTS.has(rawSort) ? rawSort : 'newest';
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const urlPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Sinkronkan input saat parameter URL berubah dari navigasi luar (mis. Beranda atau tombol Kembali).
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Debounce pencarian ke URL agar permintaan server hemat dan tautan tetap bisa dibagikan.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return undefined;

    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) next.set('search', trimmed);
          else next.delete('search');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, setSearchParams]);

  const queryParams = {
    page: urlPage,
    limit: PAGE_SIZE,
    ...(urlSearch ? { search: urlSearch } : {}),
    ...(urlCategory ? { category: urlCategory } : {}),
    sort: urlSort,
  };

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(queryParams),
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({
        page: String(urlPage),
        limit: String(PAGE_SIZE),
        sort: urlSort,
      });
      if (urlSearch) qs.set('search', urlSearch);
      if (urlCategory) qs.set('category', urlCategory);
      return api.get(`/projects?${qs}`, { auth: false, signal });
    },
    placeholderData: keepPreviousData,
  });

  const projects = projectsQuery.data?.data ?? [];
  const meta = projectsQuery.data?.meta ?? { page: urlPage, totalPages: 1, total: 0 };
  const hasActiveFilters = Boolean(urlSearch || urlCategory || urlSort !== 'newest');
  const activeSortLabel = SORT_OPTIONS.find((item) => item.value === urlSort)?.label ?? 'Terbaru';

  const updateCategory = (nextCategory) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextCategory) next.set('category', nextCategory);
      else next.delete('category');
      next.delete('page');
      return next;
    });
  };

  const updateSort = (nextSort) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextSort && nextSort !== 'newest') next.set('sort', nextSort);
      else next.delete('sort');
      next.delete('page');
      return next;
    });
  };

  const updatePage = (nextPage) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage > 1) next.set('page', String(nextPage));
      else next.delete('page');
      return next;
    });
    directoryTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('search');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleGalangDana = () => {
    if (user) setShowCreateModal(true);
    else navigate('/login?redirect=%2Fprojects');
  };

  return (
    <div className="bg-canvas pb-16 sm:pb-20">
      <header ref={directoryTopRef} className="scroll-mt-20 border-b border-border bg-surface">
        <div className="container pt-7 sm:pt-9">
          <div className="flex flex-col gap-5 pb-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-4xl">
                Kegiatan Sosial
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
                Seluruh kampanye telah ditinjau admin dan mencatat progres hanya dari donasi terverifikasi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {!projectsQuery.isLoading && !projectsQuery.isError && (
                <p className="text-sm text-ink-muted" aria-live="polite">
                  Menampilkan{' '}
                  <span className="font-semibold text-ink tabular-nums">{formatNumber(projects.length)}</span> dari{' '}
                  <span className="font-semibold text-ink tabular-nums">{formatNumber(meta.total)}</span> kegiatan
                </p>
              )}
              <Button variant="primary" size="md" onClick={handleGalangDana}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Galang Dana
              </Button>
            </div>
          </div>

          <div
            aria-label="Filter dan pencarian kegiatan"
            className="flex flex-col gap-3 border-t border-border py-4 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <label htmlFor="projects-search-input" className="sr-only">
                Cari kegiatan sosial
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="projects-search-input"
                name="search"
                type="search"
                autoComplete="off"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari kegiatan atau lokasi…"
                className="min-h-11 w-full rounded-[10px] border border-border-strong bg-surface py-2.5 pr-12 pl-10 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus:border-verified focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Urutkan kegiatan, saat ini ${activeSortLabel}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-[background-color,border-color] duration-150 hover:border-sea hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                  >
                    <ArrowUpDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    <span>{activeSortLabel}</span>
                    <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  {SORT_OPTIONS.map((option) => {
                    const selected = urlSort === option.value;
                    return (
                      <DropdownMenuItem
                        key={option.value}
                        onSelect={() => updateSort(option.value)}
                        className="justify-between"
                      >
                        <span className={selected ? 'font-semibold text-sea' : 'text-ink'}>{option.label}</span>
                        {selected && <Check className="h-4 w-4 text-verified" aria-hidden="true" />}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>

              {hasActiveFilters && (
                <Button variant="ghost" size="md" onClick={resetAllFilters} className="shrink-0">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              )}
            </div>
          </div>

          <div
            className="-mb-px flex flex-nowrap items-center gap-1 overflow-x-auto"
            role="group"
            aria-label="Filter kategori kegiatan"
          >
            <button
              type="button"
              aria-pressed={urlCategory === ''}
              onClick={() => updateCategory('')}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center border-b-2 px-3.5 py-2.5 text-sm font-semibold',
                'transition-[color,border-color] duration-150 ease-[var(--ease-atlas)]',
                'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified',
                urlCategory === ''
                  ? 'border-sea text-sea'
                  : 'border-transparent text-ink-secondary hover:border-border-strong hover:text-ink',
              )}
            >
              Semua
            </button>
            {CATEGORIES.map((item) => {
              const active = urlCategory === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateCategory(item.value)}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 items-center border-b-2 px-3.5 py-2.5 text-sm font-semibold',
                    'transition-[color,border-color] duration-150 ease-[var(--ease-atlas)]',
                    'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified',
                    active
                      ? 'border-sea text-sea'
                      : 'border-transparent text-ink-secondary hover:border-border-strong hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="container pt-8">
        <section aria-busy={projectsQuery.isFetching} aria-labelledby="projects-results-heading">
          <h2 id="projects-results-heading" className="sr-only">
            Daftar kegiatan sosial
          </h2>
          {projectsQuery.isLoading ? (
            <SkeletonGroup label="Memuat daftar kegiatan…" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {SKELETON_SLOTS.map((slot) => (
                <SkeletonProjectCard key={slot} />
              ))}
            </SkeletonGroup>
          ) : projectsQuery.isError ? (
            <div className="mx-auto max-w-lg py-10">
              <EmptyState
                tone="error"
                title="Daftar kegiatan belum dapat dimuat"
                description={projectsQuery.error?.message || 'Periksa koneksi internet lalu coba muat ulang halaman.'}
                action={
                  <Button variant="primary" onClick={() => projectsQuery.refetch()}>
                    Coba Lagi
                  </Button>
                }
              />
            </div>
          ) : projects.length === 0 ? (
            <div className="mx-auto max-w-lg py-12">
              <EmptyState
                className="border-0 bg-transparent"
                title={hasActiveFilters ? 'Tidak ada kegiatan yang cocok' : 'Belum ada kegiatan yang tayang'}
                description={
                  hasActiveFilters
                    ? 'Ubah kata kunci pencarian atau pilih kategori lain untuk melihat kegiatan yang sedang dibuka.'
                    : 'Belum ada kampanye sosial yang disetujui saat ini. Mulai penggalangan dana pertamamu.'
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" onClick={resetAllFilters}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Reset Filter
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={handleGalangDana}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Ajukan Galang Dana
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'grid gap-6 transition-[opacity] duration-150 md:grid-cols-2 lg:grid-cols-3',
                  projectsQuery.isPlaceholderData && 'opacity-70',
                )}
              >
                {projects.map((project, index) => (
                  <ProjectCard key={project.id} project={project} priority={index < 3} />
                ))}
              </div>

              {meta.totalPages > 1 && (
                <nav
                  aria-label="Navigasi halaman direktori"
                  className="mt-10 flex flex-wrap items-center justify-center gap-3"
                >
                  <Button
                    variant="outline"
                    size="md"
                    disabled={meta.page <= 1}
                    onClick={() => updatePage(Math.max(1, meta.page - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </Button>

                  <span className="px-3 text-sm font-semibold text-ink-secondary tabular-nums">
                    Halaman {meta.page} dari {meta.totalPages}
                  </span>

                  <Button
                    variant="outline"
                    size="md"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() => updatePage(Math.min(meta.totalPages, meta.page + 1))}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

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
