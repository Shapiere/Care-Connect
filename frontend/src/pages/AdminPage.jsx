import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileImage,
  FolderHeart,
  HandCoins,
  LayoutDashboard,
  Mail,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import ConfirmModal from '../components/ConfirmModal';
import { CategoryImageFallback } from '../components/ProjectCard';
import ProofViewer from '../components/ProofViewer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../components/ui/Sheet';
import { Skeleton, SkeletonGroup, SkeletonTableRow } from '../components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { api, fetchProofObjectUrl, getToken, projectImageUrl } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { cn } from '../lib/cn';
import { formatDate, formatDateTime, formatNumber, formatRupiah, progressPercent } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';

const VALID_TABS = new Set(['statistik', 'project', 'donasi', 'relawan']);
const PAGE_SIZE = 20;
const SKELETON_ROWS = [0, 1, 2, 3, 4];

const VALID_PROJECT_STATUSES = new Set(['pending', 'approved', 'rejected']);
const VALID_DONATION_STATUSES = new Set(['pending', 'success', 'failed']);
const VALID_VOLUNTEER_STATUSES = new Set(['pending', 'accepted', 'rejected']);

const PROJECT_FILTERS = [
  { value: 'pending', label: 'Menunggu' },
  { value: '', label: 'Semua' },
  { value: 'approved', label: 'Tayang' },
  { value: 'rejected', label: 'Ditolak' },
];

const DONATION_FILTERS = [
  { value: 'pending', label: 'Menunggu' },
  { value: '', label: 'Semua' },
  { value: 'success', label: 'Terverifikasi' },
  { value: 'failed', label: 'Ditolak' },
];

const VOLUNTEER_FILTERS = [
  { value: 'pending', label: 'Menunggu' },
  { value: '', label: 'Semua' },
  { value: 'accepted', label: 'Diterima' },
  { value: 'rejected', label: 'Ditolak' },
];

const PROJECT_STATUS = {
  approved: { label: 'Tayang', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  rejected: { label: 'Ditolak', variant: 'rejected' },
};

const DONATION_STATUS = {
  success: { label: 'Terverifikasi', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  failed: { label: 'Ditolak', variant: 'rejected' },
};

const VOLUNTEER_STATUS = {
  accepted: { label: 'Diterima', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  rejected: { label: 'Ditolak', variant: 'rejected' },
};

const DESTRUCTIVE_OUTLINE_CLASS =
  'border-danger/45 bg-surface text-danger hover:border-danger hover:bg-danger-soft hover:text-danger';

function buildAdminListUrl(endpoint, page, statusFilter) {
  const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (statusFilter) qs.set('status', statusFilter);
  return `${endpoint}?${qs.toString()}`;
}

function filterByQuery(items, query, getFields) {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) =>
    getFields(item).some((field) =>
      String(field ?? '')
        .toLowerCase()
        .includes(q),
    ),
  );
}

function useClampPage(totalPages, page, setPage) {
  useEffect(() => {
    if (totalPages && page > totalPages) {
      setPage(totalPages, { replace: true });
    }
  }, [totalPages, page, setPage]);
}

function useClipboardCopy(resetKey, successMessage) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setCopied(false);
  }, [resetKey]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const copy = useCallback(
    async (value) => {
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        toast.success(successMessage);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 2000);
      } catch {
        toast.error('Tidak dapat menyalin nomor secara otomatis.');
      }
    },
    [successMessage],
  );

  return { copied, copy };
}

function RowActionButton({ isPending, pendingLabel, onClick, mobile = false }) {
  if (isPending) {
    return (
      <Button
        size="sm"
        variant="outline"
        className={
          mobile ? 'min-h-11 md:min-h-9' : 'border-sea/35 text-sea hover:border-sea hover:bg-sea hover:text-white'
        }
        onClick={onClick}
      >
        {pendingLabel}
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      className={mobile ? 'min-h-11 md:min-h-9' : 'text-ink-secondary hover:text-ink'}
      onClick={onClick}
    >
      Detail
      <ChevronRight className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}

function proofExtensionLabel(filename) {
  const ext = String(filename ?? '')
    .split('.')
    .pop()
    ?.toUpperCase();
  return ext && /^[A-Z0-9]{2,5}$/.test(ext) ? ext : 'GAMBAR';
}

function useAdminTabParams(tabKey, validStatuses, defaultStatus = 'pending') {
  const [searchParams, setSearchParams] = useSearchParams();
  const isCurrentTab = searchParams.get('tab') === tabKey;

  const rawStatus = isCurrentTab ? searchParams.get('status') : null;
  const statusFilter = rawStatus === 'all' ? '' : rawStatus && validStatuses.has(rawStatus) ? rawStatus : defaultStatus;

  const rawPage = isCurrentTab ? Number.parseInt(searchParams.get('page') ?? '1', 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const setStatusFilter = useCallback(
    (nextStatus) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tabKey);
        if (nextStatus === '') next.set('status', 'all');
        else if (nextStatus === defaultStatus) next.delete('status');
        else next.set('status', nextStatus);
        next.delete('page');
        return next;
      });
    },
    [setSearchParams, tabKey, defaultStatus],
  );

  const setPage = useCallback(
    (nextPage, options) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tabKey);
        if (nextPage > 1) next.set('page', String(nextPage));
        else next.delete('page');
        return next;
      }, options);
    },
    [setSearchParams, tabKey],
  );

  return { statusFilter, page, setStatusFilter, setPage };
}

function TableToolbar({
  filterLabel,
  options,
  value,
  onChange,
  pendingCount,
  searchId,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  shownCount,
  totalCount,
  unitLabel,
}) {
  const isSearching = Boolean(searchValue.trim());

  return (
    <div className="flex flex-col gap-3 border-b border-border bg-surface px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
      <div
        className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-subtle p-1"
        role="group"
        aria-label={filterLabel}
      >
        {options.map((option) => {
          const active = value === option.value;
          const showPendingCount = option.value === 'pending' && typeof pendingCount === 'number' && pendingCount > 0;

          return (
            <button
              key={option.value || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold md:min-h-9 sm:text-sm',
                'transition-[background-color,color] duration-150 ease-[var(--ease-atlas)]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                active ? 'bg-surface text-sea shadow-[var(--shadow-card)]' : 'text-ink-secondary hover:text-ink',
              )}
            >
              <span>{option.label}</span>
              {showPendingCount ? (
                <span
                  className={cn(
                    'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-xs font-semibold leading-none tabular-nums',
                    active ? 'bg-warning-soft text-warning-ink' : 'bg-surface text-warning-ink',
                  )}
                >
                  {formatNumber(pendingCount)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
          <label htmlFor={searchId} className="sr-only">
            {searchPlaceholder}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id={searchId}
            name={searchId}
            type="search"
            autoComplete="off"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="min-h-11 w-full rounded-[9px] border border-border-strong bg-surface pr-9 pl-9 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus-visible:border-verified focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified md:min-h-9"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-1 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {typeof totalCount === 'number' ? (
          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            {isSearching
              ? `${formatNumber(shownCount)} cocok dari ${formatNumber(totalCount)} ${unitLabel}`
              : `${formatNumber(totalCount)} ${unitLabel}`}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function PaginationBar({ meta, page, onPageChange, isFetching, shownCount, isFiltered }) {
  if (!meta) return null;

  const hasMultiplePages = meta.totalPages > 1;

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-canvas/45 px-4 py-3 sm:px-5"
      aria-label="Navigasi halaman tabel"
    >
      <p className="text-xs text-ink-muted tabular-nums">
        {hasMultiplePages
          ? `Halaman ${meta.page} dari ${meta.totalPages} (${formatNumber(meta.total)} data)`
          : isFiltered
            ? `Menampilkan ${formatNumber(shownCount)} dari ${formatNumber(meta.total)} data`
            : `Menampilkan ${formatNumber(meta.total)} data`}
        {isFetching ? <span className="ml-2">Memperbarui…</span> : null}
      </p>

      {hasMultiplePages ? (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 md:min-h-9"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Sebelumnya
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 md:min-h-9"
            disabled={page >= meta.totalPages}
            onClick={() => onPageChange(Math.min(meta.totalPages, page + 1))}
          >
            Berikutnya
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}

function TableLoadingSkeleton({ label, widths }) {
  return (
    <SkeletonGroup label={label}>
      <div className="hidden md:block">
        {SKELETON_ROWS.map((row) => (
          <SkeletonTableRow key={row} widths={widths} />
        ))}
      </div>
      <div className="divide-y divide-border md:hidden">
        {[0, 1, 2].map((card) => (
          <div key={card} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <Skeleton width="62%" height={16} />
              <Skeleton width={80} height={22} radius="9999px" />
            </div>
            <Skeleton width="48%" height={14} />
            <div className="flex items-center justify-between pt-1">
              <Skeleton width={110} height={16} />
              <Skeleton width={88} height={36} radius="9px" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/**
 * Menampilkan foto sampul kampanye termasuk yang masih Menunggu/Ditolak
 * (endpoint /api/files/projects membutuhkan Bearer token untuk status non-approved).
 */
function AdminProjectCover({ filename, status, category, title }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [loading, setLoading] = useState(Boolean(filename && status !== 'approved'));
  const [failed, setFailed] = useState(false);

  const publicSrc = status === 'approved' && filename ? projectImageUrl(filename) : null;

  useEffect(() => {
    setFailed(false);

    if (!filename || status === 'approved') {
      setObjectUrl('');
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let createdUrl = '';
    setLoading(true);
    setObjectUrl('');

    fetch(projectImageUrl(filename), {
      headers: { Authorization: `Bearer ${getToken()}` },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Image unavailable');
        return res.blob();
      })
      .then((blob) => {
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [filename, status]);

  const resolvedSrc = publicSrc || objectUrl;

  if (loading) {
    return <Skeleton className="h-full w-full rounded-none" />;
  }

  if (!resolvedSrc || failed) {
    return <CategoryImageFallback category={category} label={title} />;
  }

  return (
    <img
      src={resolvedSrc}
      alt={title}
      width={900}
      height={562}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

/**
 * Pratinjau bukti transfer langsung di dalam drawer audit donasi
 * dengan pembersihan object URL otomatis.
 */
function InlineProofPreview({ filename, donorName, onZoom }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [loading, setLoading] = useState(Boolean(filename));
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!filename) {
      setObjectUrl('');
      setLoading(false);
      setError('');
      return undefined;
    }

    let cancelled = false;
    let createdUrl = '';

    setLoading(true);
    setError('');
    setObjectUrl('');

    fetchProofObjectUrl(filename)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Bukti transfer tidak dapat dimuat.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [filename, attempt]);

  if (!filename) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl bg-canvas px-4 py-4 text-sm text-ink-muted">
        <FileImage className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Tidak ada lampiran bukti transfer untuk donasi ini.</span>
      </div>
    );
  }

  if (loading) {
    return (
      <SkeletonGroup label="Memuat bukti transfer…">
        <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      </SkeletonGroup>
    );
  }

  if (error) {
    return (
      <EmptyState
        tone="error"
        compact
        className="border-0 bg-danger-soft/70"
        title="Bukti transfer gagal dimuat"
        description={error}
        action={
          <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" onClick={() => setAttempt((n) => n + 1)}>
            Coba lagi
          </Button>
        }
      />
    );
  }

  const extLabel = proofExtensionLabel(filename);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface-subtle/50">
      <div className="flex items-center justify-center p-3">
        <img
          src={objectUrl}
          alt={`Bukti transfer dari ${donorName}`}
          width={800}
          height={600}
          className="max-h-72 w-auto max-w-full rounded-lg bg-surface object-contain"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3.5 py-2.5 sm:flex-nowrap">
        <span
          className="inline-flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-ink-secondary"
          title={filename}
        >
          <span className="truncate">Lampiran bukti transfer</span>
          <span className="shrink-0 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-ink">
            {extLabel}
          </span>
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" onClick={onZoom}>
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
            Perbesar
          </Button>
          <Button asChild size="sm" variant="ghost" className="min-h-11 md:min-h-9">
            <a href={objectUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Tab baru
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

function TabStatistik({ statsQuery, onSelectTab }) {
  if (statsQuery.isPending) {
    return (
      <SkeletonGroup label="Memuat statistik operasional…" className="space-y-6">
        <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-6 lg:divide-x lg:divide-y-0">
          <div className="space-y-2.5 p-5 lg:col-span-2">
            <Skeleton width={132} height={14} />
            <Skeleton width="76%" height={32} />
            <Skeleton width={196} height={12} />
          </div>
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="space-y-2.5 p-5">
              <Skeleton width={100} height={14} />
              <Skeleton width="48%" height={30} />
              <Skeleton width="78%" height={12} />
            </div>
          ))}
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          {[0, 1, 2].map((row) => (
            <SkeletonTableRow key={row} widths={['32%', '36%', '18%']} />
          ))}
        </div>
      </SkeletonGroup>
    );
  }

  if (statsQuery.isError) {
    return (
      <EmptyState
        tone="error"
        className="mx-auto max-w-lg"
        title="Statistik admin belum dapat dimuat"
        description={statsQuery.error?.message || 'Periksa koneksi lalu coba muat ulang.'}
        action={
          <Button variant="outline" onClick={() => statsQuery.refetch()}>
            Muat ulang
          </Button>
        }
      />
    );
  }

  const stats = statsQuery.data;
  const queues = [
    {
      tab: 'project',
      label: 'Pengajuan Galang Dana',
      description: 'Periksa kelayakan cerita, rincian target dana, tenggat, dan foto sampul kampanye.',
      count: stats.pendingProjects ?? 0,
    },
    {
      tab: 'donasi',
      label: 'Verifikasi Donasi',
      description: 'Cocokkan nominal donasi dengan lampiran bukti transfer sebelum masuk ke saldo kampanye.',
      count: stats.pendingDonations ?? 0,
    },
    {
      tab: 'relawan',
      label: 'Pendaftaran Relawan',
      description: 'Tinjau profil, nomor WhatsApp koordinasi, dan motivasi calon relawan kegiatan.',
      count: stats.pendingVolunteers ?? 0,
    },
  ];

  return (
    <div className="space-y-7">
      <section aria-labelledby="admin-summary-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="admin-summary-heading" className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
            Ringkasan Operasional
          </h2>
          <p className="text-xs text-ink-muted">Angka langsung dari seluruh transaksi dan kampanye platform.</p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-6 lg:divide-x">
          <div className="flex flex-col p-5 sm:col-span-2 lg:col-span-2">
            <span className="flex min-h-5 items-center text-xs font-semibold text-ink-secondary">
              Dana Terverifikasi
            </span>
            <p className="mt-2.5 font-mono text-2xl font-bold leading-none tracking-[-0.02em] text-ink tabular-nums sm:text-[1.75rem]">
              {formatRupiah(stats.totalFunds)}
            </p>
            <p className="mt-auto pt-3 text-xs text-ink-muted">Hanya menghitung donasi berstatus terverifikasi.</p>
          </div>

          <div className="flex flex-col border-t border-border p-5 sm:border-r lg:border-t-0 lg:border-r-0">
            <span className="flex min-h-5 items-center text-xs font-semibold text-ink-secondary">Total Donasi</span>
            <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
              {formatNumber(stats.totalDonations)}
            </p>
            <p className="mt-auto pt-3 text-xs text-ink-muted tabular-nums">
              {formatNumber(stats.successDonations)} terverifikasi, {formatNumber(stats.pendingDonations)} menunggu
            </p>
          </div>

          <div className="flex flex-col border-t border-border p-5 lg:border-t-0">
            <span className="flex min-h-5 items-center text-xs font-semibold text-ink-secondary">Total Kegiatan</span>
            <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
              {formatNumber(stats.totalProjects)}
            </p>
            <p className="mt-auto pt-3 text-xs text-ink-muted tabular-nums">
              {formatNumber(stats.pendingProjects)} menunggu tinjauan
            </p>
          </div>

          <div className="flex flex-col border-t border-border p-5 sm:border-r lg:border-t-0 lg:border-r-0">
            <span className="flex min-h-5 items-center text-xs font-semibold text-ink-secondary">
              Pendaftar Relawan
            </span>
            <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
              {formatNumber(stats.totalVolunteers)}
            </p>
            <p className="mt-auto pt-3 text-xs text-ink-muted tabular-nums">
              {formatNumber(stats.pendingVolunteers)} menunggu tinjauan
            </p>
          </div>

          <div className="flex flex-col border-t border-border p-5 lg:border-t-0">
            <span className="flex min-h-5 items-center text-xs font-semibold text-ink-secondary">
              Pengguna Terdaftar
            </span>
            <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
              {formatNumber(stats.totalUsers)}
            </p>
            <p className="mt-auto pt-3 text-xs text-ink-muted">Akun terdaftar aktif</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="admin-queue-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="admin-queue-heading" className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
            Antrean Perlu Ditindaklanjuti
          </h2>
          <p className="text-xs text-ink-muted">Pilih antrean untuk langsung membuka tab pemeriksaan terkait.</p>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {queues.map((queue) => {
            const hasPending = queue.count > 0;

            return (
              <button
                key={queue.tab}
                type="button"
                onClick={() => onSelectTab(queue.tab)}
                className="group flex w-full flex-col items-start justify-between gap-3 px-5 py-4 text-left transition-[background-color] duration-150 ease-[var(--ease-atlas)] hover:bg-canvas/75 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn('mt-2 h-2.5 w-2.5 shrink-0 rounded-full', hasPending ? 'bg-warning' : 'bg-verified')}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block font-display text-base font-bold text-ink">{queue.label}</span>
                    <span className="mt-0.5 block text-sm text-ink-secondary">{queue.description}</span>
                  </div>
                </div>

                <div className="flex w-full shrink-0 items-center justify-between gap-3 pl-5.5 sm:w-auto sm:justify-end sm:pl-0">
                  <Badge variant={hasPending ? 'pending' : 'verified'} className="tabular-nums">
                    {hasPending ? `${formatNumber(queue.count)} menunggu` : 'Antrean bersih'}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-sea transition-[transform] duration-150 ease-[var(--ease-atlas)] group-hover:translate-x-0.5">
                    Tinjau
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function TabDonasi({ pendingCount }) {
  const queryClient = useQueryClient();
  const { statusFilter, page, setStatusFilter, setPage } = useAdminTabParams('donasi', VALID_DONATION_STATUSES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [zoomProof, setZoomProof] = useState(null);
  const { copied: copiedPhone, copy: handleCopyPhone } = useClipboardCopy(
    selected?.id,
    'Nomor WhatsApp donatur disalin.',
  );

  const donationsQuery = useQuery({
    queryKey: queryKeys.adminDonations({ page, limit: PAGE_SIZE, status: statusFilter }),
    queryFn: () => api.get(buildAdminListUrl('/admin/donations', page, statusFilter)),
    placeholderData: keepPreviousData,
  });

  const donations = useMemo(() => donationsQuery.data?.data ?? [], [donationsQuery.data]);
  const meta = donationsQuery.data?.meta ?? null;

  const visibleDonations = useMemo(
    () =>
      filterByQuery(donations, searchQuery, (donation) => [
        donation.user?.name,
        donation.user?.email,
        donation.guest_name,
        donation.guest_email,
        donation.guest_phone,
        donation.project?.title,
        donation.message,
      ]),
    [donations, searchQuery],
  );

  useClampPage(meta?.totalPages, page, setPage);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/donations/${id}/status`, { status }),
    onSuccess: async (_res, variables) => {
      const invalidations = [
        queryClient.invalidateQueries({ queryKey: queryKeys.adminDonationsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myDonations }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
      ];
      if (variables.projectId) {
        invalidations.push(
          queryClient.invalidateQueries({ queryKey: queryKeys.projectDetail(variables.projectId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.donors(variables.projectId) }),
        );
      }
      await Promise.all(invalidations);

      const message =
        variables.status === 'success'
          ? 'Donasi terverifikasi dan saldo kampanye diperbarui.'
          : variables.status === 'failed'
            ? 'Donasi ditandai sebagai ditolak.'
            : 'Status donasi dikembalikan ke menunggu verifikasi.';
      toast.success(message);
      setSelected(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Gagal memperbarui status donasi.');
    },
  });

  const selectedDonorName = selected ? (selected.user?.name ?? selected.guest_name ?? 'Donatur tamu') : '';
  const selectedStatus = selected ? (DONATION_STATUS[selected.status] ?? DONATION_STATUS.pending) : null;
  const isSearching = Boolean(searchQuery.trim());

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <TableToolbar
          filterLabel="Saring status donasi"
          options={DONATION_FILTERS}
          value={statusFilter}
          pendingCount={pendingCount}
          onChange={(nextStatus) => {
            setStatusFilter(nextStatus);
            setSearchQuery('');
          }}
          searchId="admin-donations-search"
          searchPlaceholder="Cari donatur, kampanye…"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          shownCount={visibleDonations.length}
          totalCount={meta?.total}
          unitLabel="donasi"
        />

        {donationsQuery.isPending ? (
          <TableLoadingSkeleton label="Memuat daftar donasi…" widths={['20%', '22%', '14%', '12%', '14%', '10%']} />
        ) : donationsQuery.isError ? (
          <div className="p-6">
            <EmptyState
              tone="error"
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Daftar donasi gagal dimuat"
              description={donationsQuery.error?.message || 'Periksa koneksi lalu coba muat ulang.'}
              action={
                <Button variant="outline" onClick={() => donationsQuery.refetch()}>
                  Muat ulang
                </Button>
              }
            />
          </div>
        ) : donations.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={HandCoins}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title={statusFilter === 'pending' ? 'Antrean verifikasi donasi kosong' : 'Belum ada data donasi'}
              description={
                statusFilter
                  ? 'Tidak ada donasi pada status filter ini. Kamu bisa memeriksa riwayat seluruh status.'
                  : 'Belum ada transaksi donasi yang tercatat di platform.'
              }
              action={
                statusFilter ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    onClick={() => setStatusFilter('')}
                  >
                    Lihat semua donasi
                  </Button>
                ) : null
              }
            />
          </div>
        ) : visibleDonations.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Tidak ada donasi yang cocok"
              description={`Tidak ditemukan donatur atau kampanye yang sesuai dengan “${searchQuery.trim()}”.`}
              action={
                <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" onClick={() => setSearchQuery('')}>
                  Hapus pencarian
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-canvas/60 text-xs font-semibold text-ink-secondary">
                    <th scope="col" className="px-5 py-3">
                      Donatur
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Kampanye
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Nominal
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Bukti
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Tanggal
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleDonations.map((donation) => {
                    const donorName = donation.user?.name ?? donation.guest_name ?? 'Donatur tamu';
                    const statusMeta = DONATION_STATUS[donation.status] ?? DONATION_STATUS.pending;
                    const isPending = donation.status === 'pending';

                    return (
                      <tr
                        key={donation.id}
                        onClick={(event) => {
                          if (!event.target.closest('button, a')) setSelected(donation);
                        }}
                        className="cursor-pointer transition-[background-color] duration-150 hover:bg-canvas/75"
                      >
                        <td className="px-5 py-3.5 align-middle">
                          <div className="font-semibold text-ink">{donorName}</div>
                          <div className="text-xs text-ink-muted">
                            {donation.user?.email ?? donation.guest_phone ?? donation.guest_email ?? 'Donatur tamu'}
                          </div>
                        </td>
                        <td className="max-w-[240px] px-4 py-3.5 align-middle">
                          <div className="truncate font-medium text-ink" title={donation.project?.title ?? ''}>
                            {donation.project?.title ?? '—'}
                          </div>
                          {donation.message ? (
                            <div className="truncate text-xs text-ink-muted" title={donation.message}>
                              &ldquo;{donation.message}&rdquo;
                            </div>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle font-mono font-semibold text-ink tabular-nums">
                          {formatRupiah(donation.amount)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          {donation.proof_image ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-verified-ink">
                              <FileImage className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              Tersedia
                            </span>
                          ) : (
                            <span className="text-xs text-ink-muted">
                              <span aria-hidden="true">&mdash;</span>
                              <span className="sr-only">Tidak ada lampiran</span>
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-xs text-ink-muted tabular-nums">
                          {formatDate(donation.created_at)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          {donation.verified_by ? (
                            <div className="mt-1 text-xs text-ink-muted">oleh {donation.verified_by.name}</div>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right align-middle">
                          <RowActionButton
                            isPending={isPending}
                            pendingLabel="Verifikasi"
                            onClick={() => setSelected(donation)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-border md:hidden">
              {visibleDonations.map((donation) => {
                const donorName = donation.user?.name ?? donation.guest_name ?? 'Donatur tamu';
                const statusMeta = DONATION_STATUS[donation.status] ?? DONATION_STATUS.pending;
                const isPending = donation.status === 'pending';

                return (
                  <article
                    key={donation.id}
                    onClick={(event) => {
                      if (!event.target.closest('button, a')) setSelected(donation);
                    }}
                    className="cursor-pointer space-y-3 p-4 transition-[background-color] duration-150 hover:bg-canvas/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-bold text-ink">{donorName}</h3>
                        <p className="truncate text-xs text-ink-secondary">{donation.project?.title ?? '—'}</p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="font-mono text-base font-bold text-ink tabular-nums">
                        {formatRupiah(donation.amount)}
                      </span>
                      <span className="font-mono tabular-nums">{formatDate(donation.created_at)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                        <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                        {donation.proof_image ? 'Bukti transfer tersedia' : 'Tanpa bukti'}
                      </span>
                      <RowActionButton
                        isPending={isPending}
                        pendingLabel="Verifikasi"
                        mobile
                        onClick={() => setSelected(donation)}
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            <PaginationBar
              meta={meta}
              page={page}
              onPageChange={setPage}
              isFetching={donationsQuery.isFetching}
              shownCount={visibleDonations.length}
              isFiltered={isSearching}
            />
          </>
        )}
      </div>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !statusMutation.isPending) setSelected(null);
        }}
      >
        <SheetContent side="right" size="lg">
          {selected ? (
            <>
              <SheetHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle>Audit Verifikasi Donasi</SheetTitle>
                  <Badge variant={selectedStatus.variant}>{selectedStatus.label}</Badge>
                </div>
                <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums">
                  <span>
                    Ref <span className="font-mono">#{String(selected.id).slice(-6).toUpperCase()}</span>
                  </span>
                  <span>
                    Dikirim <span className="font-mono">{formatDateTime(selected.created_at)}</span>
                  </span>
                </SheetDescription>
              </SheetHeader>

              <SheetBody className="space-y-5">
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-ink-muted">Nominal Donasi</span>
                  <p className="font-mono text-2xl font-bold tracking-[-0.02em] text-ink tabular-nums sm:text-3xl">
                    {formatRupiah(selected.amount)}
                  </p>
                  <p className="flex items-center gap-2 text-xs leading-relaxed text-ink-secondary">
                    {selected.status === 'success' ? (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                    ) : selected.status === 'failed' ? (
                      <XCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                    )}
                    {selected.verified_by ? (
                      <span>
                        {selected.status === 'success' ? 'Diverifikasi' : 'Diputuskan'} oleh{' '}
                        <strong className="font-semibold text-ink">{selected.verified_by.name}</strong> pada{' '}
                        <span className="font-mono tabular-nums">{formatDateTime(selected.verified_at)}</span>
                      </span>
                    ) : (
                      <span>Cocokkan nominal dan rekening tujuan pada bukti transfer sebelum memverifikasi.</span>
                    )}
                  </p>
                </div>

                <section className="space-y-2.5 border-t border-border pt-5" aria-labelledby="audit-proof-heading">
                  <h3 id="audit-proof-heading" className="font-display text-sm font-bold text-ink">
                    Lampiran Bukti Transfer
                  </h3>
                  <InlineProofPreview
                    filename={selected.proof_image}
                    donorName={selectedDonorName}
                    onZoom={() =>
                      setZoomProof({
                        filename: selected.proof_image,
                        donorName: selectedDonorName,
                        amount: selected.amount,
                        statusLabel: selectedStatus.label,
                        statusVariant: selectedStatus.variant,
                      })
                    }
                  />
                </section>

                <section className="space-y-2.5 border-t border-border pt-5" aria-labelledby="audit-donor-heading">
                  <h3 id="audit-donor-heading" className="font-display text-sm font-bold text-ink">
                    Rincian Donatur &amp; Kampanye
                  </h3>
                  <dl className="divide-y divide-border text-sm">
                    <div className="grid grid-cols-1 gap-1 py-3 first:pt-1 sm:grid-cols-3 sm:gap-3">
                      <dt className="text-xs font-semibold text-ink-muted">Donatur</dt>
                      <dd className="min-w-0 sm:col-span-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{selectedDonorName}</span>
                          <Badge variant={selected.user ? 'neutral' : 'sea'}>
                            {selected.user ? 'Akun terdaftar' : 'Donatur tamu'}
                          </Badge>
                        </div>
                        {(selected.user?.email || selected.guest_email) && (
                          <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                            <span className="truncate">{selected.user?.email ?? selected.guest_email}</span>
                          </div>
                        )}
                        {selected.guest_phone && (
                          <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-secondary">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                            <span className="font-mono tabular-nums">{selected.guest_phone}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(selected.guest_phone)}
                              aria-label="Salin nomor WhatsApp donatur"
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-sea transition-[background-color] duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified md:min-h-9"
                            >
                              {copiedPhone ? (
                                <>
                                  <Check className="h-3 w-3 text-verified" aria-hidden="true" />
                                  Tersalin
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  Salin
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-3">
                      <dt className="text-xs font-semibold text-ink-muted">Kampanye Tujuan</dt>
                      <dd className="min-w-0 sm:col-span-2">
                        {selected.project?.id ? (
                          <Link
                            to={`/projects/${selected.project.id}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-sea underline-offset-4 hover:text-verified-ink hover:underline"
                          >
                            <span className="break-words">{selected.project.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span>{selected.project?.title ?? '—'}</span>
                        )}
                      </dd>
                    </div>

                    {selected.message ? (
                      <div className="grid grid-cols-1 gap-1 py-3 last:pb-0 sm:grid-cols-3 sm:gap-3">
                        <dt className="text-xs font-semibold text-ink-muted">Pesan Donatur</dt>
                        <dd className="min-w-0 text-ink-secondary sm:col-span-2">
                          <p className="whitespace-pre-line">{selected.message}</p>
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </section>
              </SheetBody>

              <SheetFooter className="justify-between">
                {selected.status !== 'pending' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({ id: selected.id, status: 'pending', projectId: selected.project?.id })
                    }
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Kembalikan ke Menunggu
                  </Button>
                ) : (
                  <span className="text-xs text-ink-muted">Saldo kampanye otomatis disinkronkan.</span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {selected.status !== 'failed' ? (
                    <Button
                      variant="outline"
                      className={DESTRUCTIVE_OUTLINE_CLASS}
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: selected.id, status: 'failed', projectId: selected.project?.id })
                      }
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {statusMutation.isPending && statusMutation.variables?.status === 'failed'
                        ? 'Memproses…'
                        : 'Tolak Donasi'}
                    </Button>
                  ) : null}

                  {selected.status !== 'success' ? (
                    <Button
                      variant="verified"
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: selected.id, status: 'success', projectId: selected.project?.id })
                      }
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {statusMutation.isPending && statusMutation.variables?.status === 'success'
                        ? 'Memverifikasi…'
                        : 'Verifikasi Donasi'}
                    </Button>
                  ) : null}
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {zoomProof ? (
        <ProofViewer
          filename={zoomProof.filename}
          donorName={zoomProof.donorName}
          amount={zoomProof.amount}
          statusLabel={zoomProof.statusLabel}
          statusVariant={zoomProof.statusVariant}
          onClose={() => setZoomProof(null)}
        />
      ) : null}
    </div>
  );
}

function TabProject({ pendingCount }) {
  const queryClient = useQueryClient();
  const { statusFilter, page, setStatusFilter, setPage } = useAdminTabParams('project', VALID_PROJECT_STATUSES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const rejectTextareaRef = useRef(null);

  const projectsQuery = useQuery({
    queryKey: queryKeys.adminProjects({ page, limit: PAGE_SIZE, status: statusFilter }),
    queryFn: () => api.get(buildAdminListUrl('/admin/projects', page, statusFilter)),
    placeholderData: keepPreviousData,
  });

  const projects = useMemo(() => projectsQuery.data?.data ?? [], [projectsQuery.data]);
  const meta = projectsQuery.data?.meta ?? null;

  const visibleProjects = useMemo(
    () =>
      filterByQuery(projects, searchQuery, (project) => [
        project.title,
        project.owner?.name,
        project.owner?.email,
        categoryLabel(project.category),
      ]),
    [projects, searchQuery],
  );

  useClampPage(meta?.totalPages, page, setPage);

  useEffect(() => {
    setShowRejectForm(false);
    setRejectReason('');
    setRejectError('');
  }, [selected?.id]);

  useEffect(() => {
    if (!showRejectForm) return undefined;
    const frame = requestAnimationFrame(() => {
      rejectTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      rejectTextareaRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [showRejectForm]);

  const statusMutation = useMutation({
    mutationFn: ({ id, status, rejection_reason }) =>
      api.put(`/admin/projects/${id}/status`, { status, rejection_reason }),
    onSuccess: async (_res, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.adminProjectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectDetail(variables.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
      ]);

      const message =
        variables.status === 'approved'
          ? 'Pengajuan galang dana disetujui dan kini tayang ke publik.'
          : variables.status === 'rejected'
            ? 'Pengajuan ditolak dan alasan dikirim ke pengaju.'
            : 'Status galang dana dikembalikan ke menunggu tinjauan.';
      toast.success(message);
      setSelected(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Gagal memperbarui status pengajuan.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/projects/${id}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.adminProjectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
      ]);
      toast.success('Galang dana berhasil dihapus.');
      setToDelete(null);
      setSelected(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Gagal menghapus galang dana.');
      setToDelete(null);
    },
  });

  const handleRejectSubmit = (event) => {
    event.preventDefault();
    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setRejectError('Alasan penolakan minimal 5 karakter agar pengaju tahu bagian yang perlu diperbaiki.');
      requestAnimationFrame(() => {
        rejectTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        rejectTextareaRef.current?.focus();
      });
      return;
    }
    setRejectError('');
    statusMutation.mutate({ id: selected.id, status: 'rejected', rejection_reason: trimmed });
  };

  const selectedStatus = selected ? (PROJECT_STATUS[selected.status] ?? PROJECT_STATUS.pending) : null;
  const selectedPercent = selected ? progressPercent(selected.current_donation, selected.target_donation) : 0;
  const isSearching = Boolean(searchQuery.trim());

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <TableToolbar
          filterLabel="Saring status kegiatan"
          options={PROJECT_FILTERS}
          value={statusFilter}
          pendingCount={pendingCount}
          onChange={(nextStatus) => {
            setStatusFilter(nextStatus);
            setSearchQuery('');
          }}
          searchId="admin-projects-search"
          searchPlaceholder="Cari judul atau pengaju…"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          shownCount={visibleProjects.length}
          totalCount={meta?.total}
          unitLabel="kampanye"
        />

        {projectsQuery.isPending ? (
          <TableLoadingSkeleton label="Memuat daftar kegiatan…" widths={['26%', '16%', '14%', '14%', '12%', '10%']} />
        ) : projectsQuery.isError ? (
          <div className="p-6">
            <EmptyState
              tone="error"
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Daftar kegiatan gagal dimuat"
              description={projectsQuery.error?.message || 'Periksa koneksi lalu coba muat ulang.'}
              action={
                <Button variant="outline" onClick={() => projectsQuery.refetch()}>
                  Muat ulang
                </Button>
              }
            />
          </div>
        ) : projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderHeart}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title={statusFilter === 'pending' ? 'Tidak ada pengajuan menunggu tinjauan' : 'Belum ada data kegiatan'}
              description={
                statusFilter
                  ? 'Semua pengajuan pada status ini sudah ditindaklanjuti. Ubah filter untuk melihat kampanye lainnya.'
                  : 'Belum ada kampanye galang dana yang diajukan.'
              }
              action={
                statusFilter ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    onClick={() => setStatusFilter('')}
                  >
                    Lihat semua kegiatan
                  </Button>
                ) : null
              }
            />
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Tidak ada kampanye yang cocok"
              description={`Tidak ditemukan kampanye yang sesuai dengan “${searchQuery.trim()}”.`}
              action={
                <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" onClick={() => setSearchQuery('')}>
                  Hapus pencarian
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-canvas/60 text-xs font-semibold text-ink-secondary">
                    <th scope="col" className="px-5 py-3">
                      Kampanye
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Pengaju
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Target
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Terkumpul
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Tenggat
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleProjects.map((project) => {
                    const statusMeta = PROJECT_STATUS[project.status] ?? PROJECT_STATUS.pending;
                    const isPending = project.status === 'pending';

                    return (
                      <tr
                        key={project.id}
                        onClick={(event) => {
                          if (!event.target.closest('button, a')) setSelected(project);
                        }}
                        className="cursor-pointer transition-[background-color] duration-150 hover:bg-canvas/75"
                      >
                        <td className="max-w-[270px] px-5 py-3.5 align-middle">
                          <div className="truncate font-semibold text-ink" title={project.title}>
                            {project.title}
                          </div>
                          <div className="mt-0.5 text-xs text-ink-muted">{categoryLabel(project.category)}</div>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="font-medium text-ink">{project.owner?.name ?? '—'}</div>
                          <div className="text-xs text-ink-muted">{project.owner?.email ?? ''}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle font-mono text-ink tabular-nums">
                          {formatRupiah(project.target_donation)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                          <div className="font-mono font-semibold text-ink tabular-nums">
                            {formatRupiah(project.current_donation)}
                          </div>
                          <div className="text-xs text-ink-muted tabular-nums">
                            {formatNumber(project._count?.donations ?? 0)} donasi
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-xs text-ink-muted tabular-nums">
                          {formatDate(project.deadline)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right align-middle">
                          <RowActionButton
                            isPending={isPending}
                            pendingLabel="Tinjau"
                            onClick={() => setSelected(project)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-border md:hidden">
              {visibleProjects.map((project) => {
                const statusMeta = PROJECT_STATUS[project.status] ?? PROJECT_STATUS.pending;
                const isPending = project.status === 'pending';

                return (
                  <article
                    key={project.id}
                    onClick={(event) => {
                      if (!event.target.closest('button, a')) setSelected(project);
                    }}
                    className="cursor-pointer space-y-3 p-4 transition-[background-color] duration-150 hover:bg-canvas/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <span className="text-xs font-medium text-ink-muted">{categoryLabel(project.category)}</span>
                        <h3 className="font-display text-base font-bold text-ink">{project.title}</h3>
                        <p className="text-xs text-ink-secondary">Pengaju: {project.owner?.name ?? '—'}</p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="block text-ink-muted">Terkumpul</span>
                        <strong className="font-mono font-semibold text-ink tabular-nums">
                          {formatRupiah(project.current_donation)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-ink-muted">Target</span>
                        <strong className="font-mono font-semibold text-ink tabular-nums">
                          {formatRupiah(project.target_donation)}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-ink-muted tabular-nums">
                        Tenggat <span className="font-mono">{formatDate(project.deadline)}</span>
                      </span>
                      <RowActionButton
                        isPending={isPending}
                        pendingLabel="Tinjau"
                        mobile
                        onClick={() => setSelected(project)}
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            <PaginationBar
              meta={meta}
              page={page}
              onPageChange={setPage}
              isFetching={projectsQuery.isFetching}
              shownCount={visibleProjects.length}
              isFiltered={isSearching}
            />
          </>
        )}
      </div>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !statusMutation.isPending && !deleteMutation.isPending) setSelected(null);
        }}
      >
        <SheetContent side="right" size="lg">
          {selected ? (
            <>
              <SheetHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle>Tinjauan Pengajuan Kegiatan</SheetTitle>
                  <Badge variant={selectedStatus.variant}>{selectedStatus.label}</Badge>
                </div>
                <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Diajukan oleh {selected.owner?.name ?? '—'}</span>
                  <Link
                    to={`/projects/${selected.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-sea hover:text-verified-ink hover:underline"
                  >
                    {selected.status === 'approved' ? 'Buka Halaman Publik' : 'Pratinjau Halaman'}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </SheetDescription>
              </SheetHeader>

              <SheetBody className="space-y-5">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-subtle">
                  <AdminProjectCover
                    filename={selected.image_url}
                    status={selected.status}
                    category={selected.category}
                    title={selected.title}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-sea">{categoryLabel(selected.category)}</span>
                    <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
                    <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Tenggat <span className="font-mono">{formatDate(selected.deadline)}</span>
                      </span>
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-ink">
                    {selected.title}
                  </h3>
                </div>

                {selected.status === 'approved' ? (
                  <div className="space-y-2.5 border-t border-border pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="block text-xs text-ink-muted">Dana Terkumpul</span>
                        <span className="font-mono text-lg font-bold text-ink tabular-nums">
                          {formatRupiah(selected.current_donation)}
                        </span>
                      </div>
                      <div className="sm:text-right">
                        <span className="block text-xs text-ink-muted">Target Penggalangan</span>
                        <span className="font-mono text-sm font-semibold text-ink-secondary tabular-nums">
                          {formatRupiah(selected.target_donation)}
                        </span>
                      </div>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
                      role="progressbar"
                      aria-valuenow={selectedPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres donasi ${selected.title}`}
                    >
                      <div
                        className="h-full w-full origin-left rounded-full bg-verified"
                        style={{ transform: `scaleX(${selectedPercent / 100})` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
                      <span className="font-semibold text-verified-ink">{selectedPercent}% tercapai</span>
                      <span>{formatNumber(selected._count?.donations ?? 0)} donasi terverifikasi</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                    <div>
                      <span className="block text-xs text-ink-muted">Target Penggalangan</span>
                      <span className="font-mono text-base font-bold text-ink tabular-nums">
                        {formatRupiah(selected.target_donation)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                      <Clock
                        className={
                          selected.status === 'rejected'
                            ? 'h-3.5 w-3.5 shrink-0 text-danger'
                            : 'h-3.5 w-3.5 shrink-0 text-warning'
                        }
                        aria-hidden="true"
                      />
                      Belum tayang ke publik
                    </span>
                  </div>
                )}

                <dl className="divide-y divide-border border-t border-border text-sm">
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">Pengaju</dt>
                    <dd className="sm:col-span-2">
                      <div className="font-semibold text-ink">{selected.owner?.name ?? '—'}</div>
                      {selected.owner?.email ? (
                        <div className="text-xs text-ink-secondary">{selected.owner.email}</div>
                      ) : null}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">Dibuat Pada</dt>
                    <dd className="font-mono text-xs text-ink-secondary tabular-nums sm:col-span-2">
                      {formatDateTime(selected.created_at)}
                    </dd>
                  </div>
                </dl>

                <section className="space-y-2 border-t border-border pt-4" aria-labelledby="project-review-desc">
                  <h4 id="project-review-desc" className="font-display text-sm font-bold text-ink">
                    Deskripsi &amp; Rencana Penggunaan Dana
                  </h4>
                  <div className="space-y-3 text-sm leading-relaxed text-ink-secondary text-pretty">
                    {String(selected.description ?? '')
                      .split(/\n\s*\n/)
                      .map((paragraph) => paragraph.trim())
                      .filter(Boolean)
                      .map((paragraph, idx) => (
                        <p key={idx} className="whitespace-pre-line">
                          {paragraph}
                        </p>
                      ))}
                  </div>
                </section>

                {selected.rejection_reason ? (
                  <div className="flex items-start gap-3 rounded-xl bg-danger-soft/80 p-4 text-sm text-ink">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                    <div className="space-y-1">
                      <strong className="block text-xs font-semibold text-danger">Catatan Penolakan Sebelumnya</strong>
                      <p className="text-sm text-ink-secondary">{selected.rejection_reason}</p>
                    </div>
                  </div>
                ) : null}

                {showRejectForm ? (
                  <form
                    id="admin-project-reject-form"
                    noValidate
                    onSubmit={handleRejectSubmit}
                    className="space-y-3 border-t border-border pt-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="admin-reject-reason" className="text-sm font-semibold text-danger">
                        Alasan Penolakan Pengajuan <span aria-hidden="true">*</span>
                      </label>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {rejectReason.trim().length}/500
                      </span>
                    </div>
                    <textarea
                      ref={rejectTextareaRef}
                      id="admin-reject-reason"
                      name="rejection_reason"
                      rows={3}
                      minLength={5}
                      maxLength={500}
                      autoComplete="off"
                      value={rejectReason}
                      onChange={(event) => {
                        setRejectReason(event.target.value);
                        if (rejectError) setRejectError('');
                      }}
                      placeholder="Contoh: Rincian alokasi dana dan lokasi penerima manfaat belum dijelaskan…"
                      aria-invalid={Boolean(rejectError)}
                      aria-describedby={rejectError ? 'admin-reject-error' : 'admin-reject-help'}
                      required
                      className={cn(
                        'w-full rounded-[10px] border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger',
                        rejectError ? 'border-danger' : 'border-border-strong',
                      )}
                    />
                    <p id="admin-reject-help" className="text-xs text-ink-secondary">
                      Alasan ini dikirim otomatis sebagai notifikasi ke pengaju (minimal 5 karakter).
                    </p>
                    {rejectError ? (
                      <p id="admin-reject-error" role="alert" className="text-xs font-semibold text-danger">
                        {rejectError}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-11 md:min-h-9"
                        disabled={statusMutation.isPending}
                        onClick={() => {
                          setShowRejectForm(false);
                          setRejectError('');
                        }}
                      >
                        Batal
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        variant="danger"
                        className="min-h-11 md:min-h-9"
                        disabled={statusMutation.isPending}
                      >
                        {statusMutation.isPending ? 'Mengirim Penolakan…' : 'Konfirmasi Tolak Pengajuan'}
                      </Button>
                    </div>
                  </form>
                ) : null}
              </SheetBody>

              <SheetFooter className="justify-between">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={statusMutation.isPending || deleteMutation.isPending}
                  onClick={() => setToDelete(selected)}
                  className="min-h-11 text-ink-muted hover:bg-danger-soft hover:text-danger md:min-h-9"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Hapus Kegiatan
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  {selected.status === 'approved' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11 md:min-h-9"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: selected.id, status: 'pending' })}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Kembalikan ke Menunggu
                    </Button>
                  ) : null}

                  {!showRejectForm && selected.status !== 'rejected' ? (
                    <Button
                      variant="outline"
                      className={DESTRUCTIVE_OUTLINE_CLASS}
                      disabled={statusMutation.isPending}
                      onClick={() => setShowRejectForm(true)}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Tolak Pengajuan
                    </Button>
                  ) : null}

                  {selected.status !== 'approved' ? (
                    <Button
                      variant="verified"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: selected.id, status: 'approved' })}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {statusMutation.isPending && statusMutation.variables?.status === 'approved'
                        ? 'Menyetujui…'
                        : 'Setujui & Tayangkan'}
                    </Button>
                  ) : null}
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Hapus galang dana ini?"
        message={`Hapus kegiatan “${toDelete?.title ?? ''}” secara permanen? Kegiatan yang sudah memiliki riwayat donasi akan ditolak sistem untuk menjaga rekam audit.`}
        confirmLabel="Hapus Permanen"
        onConfirm={() => {
          if (toDelete) deleteMutation.mutate(toDelete.id);
        }}
        onCancel={() => setToDelete(null)}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

function TabRelawan({ pendingCount }) {
  const queryClient = useQueryClient();
  const { statusFilter, page, setStatusFilter, setPage } = useAdminTabParams('relawan', VALID_VOLUNTEER_STATUSES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const { copied: copiedPhone, copy: handleCopyPhone } = useClipboardCopy(
    selected?.id,
    'Nomor WhatsApp relawan disalin.',
  );

  const volunteersQuery = useQuery({
    queryKey: queryKeys.adminVolunteers({ page, limit: PAGE_SIZE, status: statusFilter }),
    queryFn: () => api.get(buildAdminListUrl('/admin/volunteers', page, statusFilter)),
    placeholderData: keepPreviousData,
  });

  const volunteers = useMemo(() => volunteersQuery.data?.data ?? [], [volunteersQuery.data]);
  const meta = volunteersQuery.data?.meta ?? null;

  const visibleVolunteers = useMemo(
    () =>
      filterByQuery(volunteers, searchQuery, (volunteer) => [
        volunteer.user?.name,
        volunteer.user?.email,
        volunteer.phone,
        volunteer.project?.title,
      ]),
    [volunteers, searchQuery],
  );

  useClampPage(meta?.totalPages, page, setPage);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/volunteers/${id}/status`, { status }),
    onSuccess: async (_res, variables) => {
      const invalidations = [
        queryClient.invalidateQueries({ queryKey: queryKeys.adminVolunteersAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myVolunteers }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
      ];
      if (variables.projectId) {
        invalidations.push(queryClient.invalidateQueries({ queryKey: queryKeys.volunteers(variables.projectId) }));
      }
      await Promise.all(invalidations);

      const message =
        variables.status === 'accepted'
          ? 'Pendaftar diterima sebagai relawan dan notifikasi dikirim.'
          : variables.status === 'rejected'
            ? 'Pendaftaran relawan ditolak.'
            : 'Status relawan dikembalikan ke menunggu tinjauan.';
      toast.success(message);
      setSelected(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Gagal memperbarui status relawan.');
    },
  });

  const selectedStatus = selected ? (VOLUNTEER_STATUS[selected.status] ?? VOLUNTEER_STATUS.pending) : null;
  const isSearching = Boolean(searchQuery.trim());

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <TableToolbar
          filterLabel="Saring status relawan"
          options={VOLUNTEER_FILTERS}
          value={statusFilter}
          pendingCount={pendingCount}
          onChange={(nextStatus) => {
            setStatusFilter(nextStatus);
            setSearchQuery('');
          }}
          searchId="admin-volunteers-search"
          searchPlaceholder="Cari relawan, kampanye…"
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          shownCount={visibleVolunteers.length}
          totalCount={meta?.total}
          unitLabel="pendaftar"
        />

        {volunteersQuery.isPending ? (
          <TableLoadingSkeleton label="Memuat daftar relawan…" widths={['24%', '30%', '16%', '14%', '10%']} />
        ) : volunteersQuery.isError ? (
          <div className="p-6">
            <EmptyState
              tone="error"
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Daftar relawan gagal dimuat"
              description={volunteersQuery.error?.message || 'Periksa koneksi lalu coba muat ulang.'}
              action={
                <Button variant="outline" onClick={() => volunteersQuery.refetch()}>
                  Muat ulang
                </Button>
              }
            />
          </div>
        ) : volunteers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title={statusFilter === 'pending' ? 'Tidak ada pendaftar menunggu tinjauan' : 'Belum ada data relawan'}
              description={
                statusFilter
                  ? 'Semua pendaftaran pada status ini telah ditindaklanjuti. Ubah filter untuk melihat seluruh relawan.'
                  : 'Belum ada pengguna yang mendaftar sebagai relawan.'
              }
              action={
                statusFilter ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    onClick={() => setStatusFilter('')}
                  >
                    Lihat semua relawan
                  </Button>
                ) : null
              }
            />
          </div>
        ) : visibleVolunteers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              compact
              className="mx-auto max-w-md border-0 bg-transparent"
              title="Tidak ada pendaftar yang cocok"
              description={`Tidak ditemukan pendaftar atau kampanye yang sesuai dengan “${searchQuery.trim()}”.`}
              action={
                <Button size="sm" variant="outline" className="min-h-11 md:min-h-9" onClick={() => setSearchQuery('')}>
                  Hapus pencarian
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-canvas/60 text-xs font-semibold text-ink-secondary">
                    <th scope="col" className="px-5 py-3">
                      Relawan
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Kampanye
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Tanggal Daftar
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleVolunteers.map((volunteer) => {
                    const statusMeta = VOLUNTEER_STATUS[volunteer.status] ?? VOLUNTEER_STATUS.pending;
                    const isPending = volunteer.status === 'pending';

                    return (
                      <tr
                        key={volunteer.id}
                        onClick={(event) => {
                          if (!event.target.closest('button, a')) setSelected(volunteer);
                        }}
                        className="cursor-pointer transition-[background-color] duration-150 hover:bg-canvas/75"
                      >
                        <td className="px-5 py-3.5 align-middle">
                          <div className="font-semibold text-ink">{volunteer.user?.name ?? '—'}</div>
                          <div className="text-xs text-ink-muted">{volunteer.user?.email ?? ''}</div>
                        </td>
                        <td className="max-w-[280px] px-4 py-3.5 align-middle">
                          <div className="truncate font-medium text-ink" title={volunteer.project?.title ?? ''}>
                            {volunteer.project?.title ?? '—'}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-xs text-ink-muted tabular-nums">
                          {formatDate(volunteer.joined_at)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right align-middle">
                          <RowActionButton
                            isPending={isPending}
                            pendingLabel="Tinjau"
                            onClick={() => setSelected(volunteer)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-border md:hidden">
              {visibleVolunteers.map((volunteer) => {
                const statusMeta = VOLUNTEER_STATUS[volunteer.status] ?? VOLUNTEER_STATUS.pending;
                const isPending = volunteer.status === 'pending';

                return (
                  <article
                    key={volunteer.id}
                    onClick={(event) => {
                      if (!event.target.closest('button, a')) setSelected(volunteer);
                    }}
                    className="cursor-pointer space-y-3 p-4 transition-[background-color] duration-150 hover:bg-canvas/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-bold text-ink">
                          {volunteer.user?.name ?? '—'}
                        </h3>
                        <p className="truncate text-xs text-ink-secondary">{volunteer.project?.title ?? '—'}</p>
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-ink-muted tabular-nums">
                        Daftar <span className="font-mono">{formatDate(volunteer.joined_at)}</span>
                      </span>
                      <RowActionButton
                        isPending={isPending}
                        pendingLabel="Tinjau"
                        mobile
                        onClick={() => setSelected(volunteer)}
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            <PaginationBar
              meta={meta}
              page={page}
              onPageChange={setPage}
              isFetching={volunteersQuery.isFetching}
              shownCount={visibleVolunteers.length}
              isFiltered={isSearching}
            />
          </>
        )}
      </div>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !statusMutation.isPending) setSelected(null);
        }}
      >
        <SheetContent side="right" size="md">
          {selected ? (
            <>
              <SheetHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle>Tinjauan Pendaftar Relawan</SheetTitle>
                  <Badge variant={selectedStatus.variant}>{selectedStatus.label}</Badge>
                </div>
                <SheetDescription className="text-xs tabular-nums">
                  Mendaftar pada <span className="font-mono">{formatDateTime(selected.joined_at)}</span>
                </SheetDescription>
              </SheetHeader>

              <SheetBody className="space-y-5">
                <dl className="divide-y divide-border text-sm">
                  <div className="grid grid-cols-1 gap-1 py-3 first:pt-0 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">Nama Lengkap</dt>
                    <dd className="font-semibold text-ink sm:col-span-2">{selected.user?.name ?? '—'}</dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">Email</dt>
                    <dd className="min-w-0 truncate text-ink-secondary sm:col-span-2">{selected.user?.email ?? '—'}</dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">WhatsApp</dt>
                    <dd className="flex flex-wrap items-center gap-2 sm:col-span-2">
                      <span className="font-mono font-semibold text-ink tabular-nums">{selected.phone ?? '—'}</span>
                      {selected.phone ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopyPhone(selected.phone)}
                          aria-label="Salin nomor WhatsApp relawan"
                          className="min-h-11 px-3 text-xs md:min-h-9"
                        >
                          {copiedPhone ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Salin
                            </>
                          )}
                        </Button>
                      ) : null}
                    </dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-3 last:pb-0 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-ink-muted">Kampanye</dt>
                    <dd className="min-w-0 sm:col-span-2">
                      {selected.project?.id ? (
                        <Link
                          to={`/projects/${selected.project.id}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-sea hover:text-verified-ink hover:underline"
                        >
                          <span className="break-words">{selected.project.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span>{selected.project?.title ?? '—'}</span>
                      )}
                    </dd>
                  </div>
                </dl>

                <section className="space-y-1.5 border-t border-border pt-4" aria-labelledby="volunteer-reason-heading">
                  <h3 id="volunteer-reason-heading" className="font-display text-sm font-bold text-ink">
                    Alasan &amp; Kesiapan Bergabung
                  </h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                    {selected.reason || 'Tidak ada alasan tambahan.'}
                  </p>
                </section>
              </SheetBody>

              <SheetFooter className="justify-between">
                {selected.status !== 'pending' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        id: selected.id,
                        status: 'pending',
                        projectId: selected.project?.id,
                      })
                    }
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Kembalikan ke Menunggu
                  </Button>
                ) : (
                  <span className="text-xs text-ink-muted">Keputusan langsung dikirim ke relawan.</span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {selected.status !== 'rejected' ? (
                    <Button
                      variant="outline"
                      className={DESTRUCTIVE_OUTLINE_CLASS}
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({
                          id: selected.id,
                          status: 'rejected',
                          projectId: selected.project?.id,
                        })
                      }
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {statusMutation.isPending && statusMutation.variables?.status === 'rejected'
                        ? 'Memproses…'
                        : 'Tolak Pendaftaran'}
                    </Button>
                  ) : null}

                  {selected.status !== 'accepted' ? (
                    <Button
                      variant="verified"
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({
                          id: selected.id,
                          status: 'accepted',
                          projectId: selected.project?.id,
                        })
                      }
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {statusMutation.isPending && statusMutation.variables?.status === 'accepted'
                        ? 'Menyimpan…'
                        : 'Terima Relawan'}
                    </Button>
                  ) : null}
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabsListRef = useRef(null);
  const rawTab = searchParams.get('tab');
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : 'statistik';

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const activeTrigger = tabsListRef.current?.querySelector('[data-state="active"]');
      activeTrigger?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab]);

  const statsQuery = useQuery({
    queryKey: queryKeys.adminStats,
    queryFn: async () => {
      const { data } = await api.get('/admin/stats');
      return data;
    },
  });

  const stats = statsQuery.data;
  const pendingProjects = stats?.pendingProjects ?? 0;
  const pendingDonations = stats?.pendingDonations ?? 0;
  const pendingVolunteers = stats?.pendingVolunteers ?? 0;
  const totalPending = pendingProjects + pendingDonations + pendingVolunteers;

  const pendingTabs = [
    { key: 'donasi', count: pendingDonations },
    { key: 'project', count: pendingProjects },
    { key: 'relawan', count: pendingVolunteers },
  ].filter((item) => item.count > 0);

  const nextPendingTab = pendingTabs.find((item) => item.key !== activeTab)?.key ?? pendingTabs[0]?.key ?? 'donasi';

  const handleTabChange = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams(nextTab === 'statistik' ? {} : { tab: nextTab });
  };

  return (
    <div className="min-h-full bg-canvas pb-12">
      <Tabs value={activeTab} onValueChange={handleTabChange} variant="underline">
        <header className="border-b border-border bg-surface">
          <div className="container pt-5 sm:pt-6">
            <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
              <Link
                to="/"
                className="rounded-sm transition-[color] duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
              >
                Beranda
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-ink-secondary">Panel Admin</span>
            </nav>

            <div className="flex flex-col gap-4 pb-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-2xl space-y-1">
                <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">
                  Panel Admin
                </h1>
                <p className="text-sm text-ink-secondary">
                  Tinjau pengajuan galang dana, verifikasi bukti transfer donasi, dan kelola pendaftaran relawan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {statsQuery.isPending ? (
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
                    <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Memeriksa antrean…
                  </span>
                ) : statsQuery.isError ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-warning/30 bg-warning-soft/75 px-3 py-1.5 text-xs font-semibold text-warning-ink">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Status antrean belum tersedia
                  </span>
                ) : totalPending > 0 ? (
                  <>
                    <span className="inline-flex items-center gap-2 rounded-full border border-warning/30 bg-warning-soft/75 px-3 py-1.5 text-xs font-semibold text-warning-ink tabular-nums">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                      <span>
                        <span className="font-mono">{formatNumber(totalPending)}</span> antrean menunggu
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="primary"
                      className="min-h-11 md:min-h-9"
                      onClick={() => handleTabChange(nextPendingTab)}
                    >
                      Mulai Tinjau
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-verified/25 bg-verified-soft px-3 py-1.5 text-xs font-semibold text-verified-ink">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Semua antrean selesai ditinjau
                  </span>
                )}
              </div>
            </div>

            <div className="relative -mb-px">
              <TabsList ref={tabsListRef} className="border-b-0 pr-10 md:pr-0" aria-label="Ruang kerja admin">
                <TabsTrigger value="statistik">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Ringkasan</span>
                </TabsTrigger>

                <TabsTrigger value="project">
                  <FolderHeart className="h-4 w-4" aria-hidden="true" />
                  <span>Kelola Kegiatan</span>
                  {pendingProjects > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-warning-soft px-1.5 py-0.5 font-mono text-xs font-bold leading-none text-warning-ink tabular-nums">
                      {formatNumber(pendingProjects)}
                    </span>
                  ) : null}
                </TabsTrigger>

                <TabsTrigger value="donasi">
                  <HandCoins className="h-4 w-4" aria-hidden="true" />
                  <span>Kelola Donasi</span>
                  {pendingDonations > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-warning-soft px-1.5 py-0.5 font-mono text-xs font-bold leading-none text-warning-ink tabular-nums">
                      {formatNumber(pendingDonations)}
                    </span>
                  ) : null}
                </TabsTrigger>

                <TabsTrigger value="relawan">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Kelola Relawan</span>
                  {pendingVolunteers > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-warning-soft px-1.5 py-0.5 font-mono text-xs font-bold leading-none text-warning-ink tabular-nums">
                      {formatNumber(pendingVolunteers)}
                    </span>
                  ) : null}
                </TabsTrigger>
              </TabsList>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface via-surface/85 to-transparent md:hidden"
              />
            </div>
          </div>
        </header>

        <div className="container pt-6">
          <TabsContent value="statistik" className="mt-0">
            <TabStatistik statsQuery={statsQuery} onSelectTab={handleTabChange} />
          </TabsContent>

          <TabsContent value="project" className="mt-0">
            <TabProject pendingCount={pendingProjects} />
          </TabsContent>

          <TabsContent value="donasi" className="mt-0">
            <TabDonasi pendingCount={pendingDonations} />
          </TabsContent>

          <TabsContent value="relawan" className="mt-0">
            <TabRelawan pendingCount={pendingVolunteers} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
