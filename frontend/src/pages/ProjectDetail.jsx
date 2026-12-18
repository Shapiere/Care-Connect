import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, HeartHandshake, MapPin, Share2, Users } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import DonationModal from '../components/DonationModal';
import ProjectCard, { CategoryImageFallback } from '../components/ProjectCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import {
  Skeleton,
  SkeletonGroup,
  SkeletonListItem,
  SkeletonProjectCard,
  SkeletonText,
} from '../components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { api, getToken, projectImageUrl } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { daysUntil, formatDate, formatNumber, formatRupiah, progressPercent, remainingAmount } from '../lib/format';
import { ATLAS_VIEWBOX, INDONESIA_PROVINCES, NEIGHBOR_LANDMASS_PATH, projectCoord } from '../lib/indonesiaGeo';
import { queryKeys } from '../lib/queryKeys';
import { getProjectRegion } from '../lib/regions';

const VOLUNTEER_STATUS = {
  accepted: { label: 'Diterima', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  rejected: { label: 'Ditolak', variant: 'rejected' },
};

const REGION_CODES = {
  sumatera_barat: 'SB',
  jawa_barat: 'JB',
  kalimantan: 'KL',
  sulawesi_tengah: 'ST',
  ntt: 'NT',
  nasional: 'ID',
};

const EQUATOR_Y = projectCoord(95, 0).y;

function getInitials(name) {
  if (!name) return 'CC';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buildCampaignRef(projectId, regionKey) {
  const prefix = REGION_CODES[regionKey] ?? 'ID';
  const tail = String(projectId ?? '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(-4)
    .toUpperCase();
  return `CC-${prefix}-${tail || '0000'}`;
}

function ProjectDetailSkeleton() {
  return (
    <SkeletonGroup label="Memuat detail kegiatan…" className="container py-8 sm:py-10">
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-4 w-24" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <Skeleton className="aspect-[16/10] w-full rounded-2xl lg:col-span-7" />
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton className="h-8 w-5/6" />
          <Skeleton className="h-4 w-44" />
          <div className="space-y-3 border-t border-border pt-4">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <Skeleton className="h-12 w-full rounded-[11px]" />
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-11 w-full rounded-[10px]" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Skeleton className="h-7 w-48" />
          <SkeletonText lines={5} height={16} gap={12} />
        </div>
        <div className="space-y-3 lg:col-span-5">
          <Skeleton className="h-11 w-full" />
          <SkeletonListItem />
          <SkeletonListItem />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export default function ProjectDetail() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const miniMapClipId = useId();

  const [imageFailed, setImageFailed] = useState(false);
  const [protectedImageUrl, setProtectedImageUrl] = useState('');
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    setImageFailed(false);
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const projectQuery = useQuery({
    queryKey: queryKeys.projectDetail(id),
    queryFn: ({ signal }) => api.get(`/projects/${id}`, { signal }),
    enabled: Boolean(id),
  });

  const project = projectQuery.data?.data ?? null;

  const donorsQuery = useQuery({
    queryKey: queryKeys.donors(id),
    queryFn: ({ signal }) => api.get(`/donations/project?project_id=${id}`, { auth: false, signal }),
    enabled: Boolean(project),
  });

  const volunteersQuery = useQuery({
    queryKey: queryKeys.volunteers(id),
    queryFn: ({ signal }) => api.get(`/volunteers?project_id=${id}`, { auth: false, signal }),
    enabled: Boolean(project),
  });

  const otherProjectsQuery = useQuery({
    queryKey: queryKeys.projects({ limit: 4 }),
    queryFn: ({ signal }) => api.get('/projects?limit=4', { auth: false, signal }),
    enabled: Boolean(project),
  });

  const donors = donorsQuery.data?.data ?? [];
  const volunteers = volunteersQuery.data?.data ?? [];
  const otherProjects = useMemo(
    () => (otherProjectsQuery.data?.data ?? []).filter((item) => item.id !== id).slice(0, 3),
    [otherProjectsQuery.data, id],
  );

  const collected = Number(project?.current_donation ?? 0);
  const target = Number(project?.target_donation ?? 0);
  const percent = progressPercent(collected, target);
  const remaining = remainingAmount(collected, target);
  const daysLeft = daysUntil(project?.deadline);
  const isCompleted = percent >= 100;
  const isClosed = daysLeft !== null && daysLeft < 0;
  const isApproved = project?.status === 'approved';
  const canDonate = Boolean(project) && isApproved && !isClosed && !isCompleted;
  const canVolunteer = Boolean(project) && isApproved && !isClosed;

  // Sampul kampanye pending/rejected hanya dapat diakses pemilik/admin lewat header Authorization.
  const rawImageUrl = project?.image_url ? projectImageUrl(project.image_url) : null;
  useEffect(() => {
    if (!rawImageUrl || isApproved) {
      setProtectedImageUrl('');
      return undefined;
    }

    const token = getToken();
    if (!token) {
      setProtectedImageUrl('');
      return undefined;
    }

    const controller = new AbortController();
    let objectUrl = '';

    fetch(rawImageUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('Image fetch failed'))))
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setProtectedImageUrl(objectUrl);
        setImageFailed(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setProtectedImageUrl('');
        setImageFailed(true);
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [rawImageUrl, isApproved]);

  // Buka otomatis modal donasi saat pengunjung tiba lewat tautan `/projects/:id?donate=1`.
  const wantsAutoDonate = searchParams.get('donate') === '1';
  useEffect(() => {
    if (!wantsAutoDonate || !project) return;

    const next = new URLSearchParams(searchParams);
    next.delete('donate');
    setSearchParams(next, { replace: true });

    if (canDonate) {
      setShowDonationModal(true);
    } else if (!isApproved) {
      toast.info('Kampanye ini belum tayang sehingga belum dapat menerima donasi.');
    } else {
      toast.info('Penggalangan dana untuk kegiatan ini sudah ditutup.');
    }
  }, [wantsAutoDonate, project, canDonate, isApproved, searchParams, setSearchParams]);

  const handleShare = async () => {
    const cleanUrl = `${window.location.origin}/projects/${id}`;
    try {
      await navigator.clipboard.writeText(cleanUrl);
      setCopiedLink(true);
      toast.success('Tautan kampanye disalin');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Tidak dapat menyalin tautan secara otomatis.');
    }
  };

  if (projectQuery.isLoading) {
    return (
      <div className="bg-canvas pb-16">
        <ProjectDetailSkeleton />
      </div>
    );
  }

  if (projectQuery.isError) {
    const notFound = projectQuery.error?.status === 404;
    return (
      <div className="bg-canvas py-16">
        <div className="container max-w-xl">
          <EmptyState
            tone={notFound ? 'neutral' : 'error'}
            title={notFound ? 'Kegiatan tidak ditemukan' : 'Detail kegiatan gagal dimuat'}
            description={
              notFound
                ? 'Kegiatan yang kamu cari mungkin belum disetujui atau tautannya sudah tidak berlaku.'
                : projectQuery.error?.message || 'Periksa koneksi internet lalu coba muat ulang.'
            }
            action={
              <>
                {!notFound && (
                  <Button variant="primary" onClick={() => projectQuery.refetch()}>
                    Coba Lagi
                  </Button>
                )}
                <Button asChild variant={notFound ? 'primary' : 'outline'}>
                  <Link to="/projects">Lihat Semua Kegiatan</Link>
                </Button>
              </>
            }
          />
        </div>
      </div>
    );
  }

  if (!project) return null;

  const region = getProjectRegion(project);
  const imageUrl = imageFailed ? null : isApproved ? rawImageUrl : protectedImageUrl || null;
  const projectRef = buildCampaignRef(project.id, region.key);
  const deadlineValue =
    daysLeft === null ? '—' : isClosed ? 'Berakhir' : daysLeft === 0 ? 'Hari terakhir' : `${daysLeft} hari`;
  const deadlineSub =
    daysLeft === null
      ? 'Tanpa tenggat'
      : isClosed
        ? `Berakhir ${formatDate(project.deadline)}`
        : `Sampai ${formatDate(project.deadline)}`;
  const statusAuditLabel =
    project.status === 'approved'
      ? 'Tayang dan isi kampanye dikunci setelah disetujui admin'
      : project.status === 'rejected'
        ? 'Ditolak admin, dapat diperbaiki penggalang sebelum diajukan ulang'
        : 'Menunggu peninjauan kelayakan oleh admin';
  const storyParagraphs = String(project.description ?? '')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <div className="bg-canvas pb-16 sm:pb-20">
      <div className="container pt-6 sm:pt-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/projects"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sea transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Semua Kegiatan</span>
          </Link>

          <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">{projectRef}</span>
        </div>

        <section className="grid items-start gap-8 lg:grid-cols-12" aria-labelledby="campaign-title">
          <div className="min-w-0 lg:col-span-7">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-subtle">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`Dokumentasi kegiatan ${project.title}`}
                  width={1000}
                  height={625}
                  fetchpriority="high"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <CategoryImageFallback category={project.category} label={project.title} />
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sea">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
                <span>{region.label}</span>
              </span>
              <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
              <span className="font-mono text-ink-muted tabular-nums">{region.coords}</span>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-surface p-6 sm:p-7 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-ink-secondary">{categoryLabel(project.category)}</span>

              {project.status === 'pending' && <Badge variant="pending">Menunggu Peninjauan</Badge>}
              {project.status === 'rejected' && <Badge variant="rejected">Ditolak Admin</Badge>}
              {isApproved && isCompleted && (
                <Badge variant="verified">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Target Tercapai
                </Badge>
              )}
              {isApproved && !isCompleted && !isClosed && daysLeft !== null && daysLeft <= 14 && (
                <Badge variant="urgent">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {daysLeft === 0 ? 'Hari terakhir' : `${daysLeft} hari lagi`}
                </Badge>
              )}
            </div>

            <h1
              id="campaign-title"
              className="mt-2.5 font-display text-2xl font-extrabold leading-snug tracking-[-0.025em] text-ink sm:text-3xl"
            >
              {project.title}
            </h1>

            {project.owner?.name && (
              <p className="mt-2 text-sm text-ink-secondary">
                Digalang oleh <strong className="font-semibold text-ink">{project.owner.name}</strong>
              </p>
            )}

            {project.status === 'rejected' && project.rejection_reason && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                <p className="font-semibold">Catatan penolakan admin</p>
                <p className="mt-1 leading-relaxed">{project.rejection_reason}</p>
              </div>
            )}

            <div className="mt-5 space-y-3 border-t border-border pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-2xl font-bold tracking-[-0.02em] text-ink tabular-nums sm:text-[1.75rem]">
                    {formatRupiah(collected)}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">Dana terverifikasi terkumpul</p>
                </div>
                <span className="font-mono text-base font-bold text-verified-ink tabular-nums">{percent}%</span>
              </div>

              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progres donasi ${project.title}`}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-verified transition-[transform] duration-300 ease-[var(--ease-atlas)]"
                  style={{ transform: `scaleX(${percent / 100})` }}
                />
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-4">
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-ink-muted">Kekurangan dana</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                    {remaining === 0 ? 'Tercapai' : formatRupiah(remaining)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-ink-muted">Target donasi</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">{formatRupiah(target)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-ink-muted">Donatur terverifikasi</dt>
                  <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                    {donorsQuery.isLoading ? '…' : formatNumber(donors.length)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-ink-muted">Sisa waktu</dt>
                  <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">{deadlineValue}</dd>
                  <dd className="text-xs text-ink-muted">{deadlineSub}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 space-y-2.5">
              <Button
                variant={canDonate ? 'beaconBright' : 'outline'}
                size="lg"
                disabled={!canDonate}
                onClick={() => setShowDonationModal(true)}
                className="w-full focus-visible:outline-sea"
              >
                {project.status === 'rejected'
                  ? 'Pengajuan Ditolak'
                  : !isApproved
                    ? 'Menunggu Persetujuan Admin'
                    : isCompleted
                      ? 'Target Tercapai'
                      : isClosed
                        ? 'Penggalangan Ditutup'
                        : 'Donasi Sekarang'}
              </Button>

              <div className="grid grid-cols-2 gap-2.5">
                {canVolunteer ? (
                  <Button asChild variant="outline" size="md">
                    <Link to={`/relawan?project_id=${project.id}`}>
                      <Users className="h-4 w-4" aria-hidden="true" />
                      <span>Jadi Relawan</span>
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="md" disabled>
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Jadi Relawan</span>
                  </Button>
                )}

                <Button variant="outline" size="md" onClick={handleShare}>
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-verified" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      <span>Bagikan</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-10 lg:col-span-7">
            <section aria-labelledby="campaign-story-heading">
              <h2 id="campaign-story-heading" className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
                Cerita kegiatan
              </h2>

              <div className="mt-4 max-w-[65ch] space-y-3.5 text-[0.975rem] leading-relaxed text-ink-secondary text-pretty">
                {storyParagraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            <section aria-labelledby="campaign-atlas-heading" className="overflow-hidden rounded-2xl bg-sea text-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sea-line px-5 py-3.5">
                <h2 id="campaign-atlas-heading" className="font-display text-base font-bold text-white">
                  Lokasi kegiatan di Atlas
                </h2>
                <span className="font-mono text-xs text-sea-muted tabular-nums">{region.coords}</span>
              </div>

              <div className="px-4 pt-3 pb-2 sm:px-5">
                <svg
                  viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`}
                  className="aspect-[1000/390] w-full"
                  role="img"
                  aria-label={`Peta lokasi kegiatan di ${region.label} (${region.coords})`}
                >
                  <defs>
                    <clipPath id={miniMapClipId}>
                      <rect x="0" y="0" width={ATLAS_VIEWBOX.width} height={ATLAS_VIEWBOX.height} />
                    </clipPath>
                  </defs>

                  <g clipPath={`url(#${miniMapClipId})`}>
                    <line
                      x1={0}
                      y1={EQUATOR_Y}
                      x2={ATLAS_VIEWBOX.width}
                      y2={EQUATOR_Y}
                      stroke="#2a6274"
                      strokeWidth="1"
                      opacity="0.3"
                      strokeDasharray="4 6"
                    />
                    <path d={NEIGHBOR_LANDMASS_PATH} fill="#10313d" stroke="#18404e" strokeWidth="0.6" />
                    <g fill="#174453" stroke="#458ba0" strokeWidth="1.6" strokeLinejoin="round">
                      {INDONESIA_PROVINCES.map((d, index) => (
                        <path key={`detail-coast-${index}`} d={d} />
                      ))}
                    </g>
                    <g fill="#174453" stroke="#225868" strokeWidth="0.55" strokeLinejoin="round">
                      {INDONESIA_PROVINCES.map((d, index) => (
                        <path key={`detail-prov-${index}`} d={d} />
                      ))}
                    </g>
                  </g>

                  <g transform={`translate(${region.x}, ${region.y})`}>
                    <circle r="22" fill="#f59e0b" opacity="0.16" />
                    <circle r="12" fill="#f59e0b" opacity="0.32" />
                    <circle r="6" fill="#f59e0b" stroke="#0d2933" strokeWidth="2" />
                  </g>
                </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sea-line px-5 py-3 text-xs text-sea-muted">
                <span className="font-semibold text-white">{region.label}</span>
                <span className="font-mono tabular-nums">{projectRef}</span>
              </div>
            </section>

            <section aria-labelledby="campaign-audit-heading">
              <h2 id="campaign-audit-heading" className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                Catatan transparansi dan audit
              </h2>

              <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-ink-muted sm:col-span-4">Penggalang</dt>
                  <dd className="font-semibold text-ink sm:col-span-8">
                    {project.owner?.name ?? 'Pengelola terdaftar'}
                  </dd>
                </div>
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-ink-muted sm:col-span-4">Tanggal diajukan</dt>
                  <dd className="font-medium text-ink tabular-nums sm:col-span-8">{formatDate(project.created_at)}</dd>
                </div>
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-ink-muted sm:col-span-4">Status persetujuan</dt>
                  <dd className="text-ink-secondary sm:col-span-8">{statusAuditLabel}</dd>
                </div>
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-medium text-ink-muted sm:col-span-4">Verifikasi saldo</dt>
                  <dd className="text-ink-secondary sm:col-span-8">
                    Bukti transfer diperiksa manual oleh admin; total dana dihitung ulang otomatis dari agregasi donasi
                    berstatus berhasil di database.
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <section className="min-w-0 lg:col-span-5" aria-label="Daftar pendukung kegiatan">
            <Tabs defaultValue="donors" variant="underline">
              <TabsList>
                <TabsTrigger value="donors">
                  <span>Donatur Terverifikasi</span>
                  <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary tabular-nums">
                    {formatNumber(donors.length)}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="volunteers">
                  <span>Relawan Bergabung</span>
                  <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary tabular-nums">
                    {formatNumber(volunteers.length)}
                  </span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="donors">
                {donorsQuery.isLoading ? (
                  <SkeletonGroup label="Memuat daftar donatur…" className="space-y-3">
                    <SkeletonListItem />
                    <SkeletonListItem />
                  </SkeletonGroup>
                ) : donorsQuery.isError ? (
                  <EmptyState
                    compact
                    tone="error"
                    title="Daftar donatur gagal dimuat"
                    description="Periksa koneksi lalu coba muat ulang daftar donatur terverifikasi."
                    action={
                      <Button variant="outline" size="sm" onClick={() => donorsQuery.refetch()}>
                        Muat Ulang
                      </Button>
                    }
                  />
                ) : donors.length === 0 ? (
                  <EmptyState
                    compact
                    icon={HeartHandshake}
                    title="Belum ada donasi terverifikasi"
                    description="Jadilah pendukung pertama yang membantu menggerakkan kegiatan ini."
                    action={
                      canDonate ? (
                        <Button
                          variant="beaconBright"
                          size="sm"
                          onClick={() => setShowDonationModal(true)}
                          className="focus-visible:outline-sea"
                        >
                          Donasi Sekarang
                        </Button>
                      ) : null
                    }
                  />
                ) : (
                  <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                    {donors.map((donor) => (
                      <li key={donor.id} className="flex items-start gap-3.5 p-4">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-verified-soft text-xs font-bold text-verified-ink"
                        >
                          {getInitials(donor.donor_name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-ink">{donor.donor_name}</p>
                            <span className="shrink-0 font-mono text-sm font-bold text-verified-ink tabular-nums">
                              {formatRupiah(donor.amount)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-muted">{formatDate(donor.created_at)}</p>
                          {donor.message && (
                            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">“{donor.message}”</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="volunteers">
                {volunteersQuery.isLoading ? (
                  <SkeletonGroup label="Memuat daftar relawan…" className="space-y-3">
                    <SkeletonListItem />
                    <SkeletonListItem />
                  </SkeletonGroup>
                ) : volunteersQuery.isError ? (
                  <EmptyState
                    compact
                    tone="error"
                    title="Daftar relawan gagal dimuat"
                    description="Periksa koneksi lalu coba muat ulang daftar relawan kegiatan ini."
                    action={
                      <Button variant="outline" size="sm" onClick={() => volunteersQuery.refetch()}>
                        Muat Ulang
                      </Button>
                    }
                  />
                ) : volunteers.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Users}
                    title="Belum ada relawan terdaftar"
                    description="Daftarkan dirimu untuk membantu penyaluran bantuan secara langsung di lapangan."
                    action={
                      canVolunteer ? (
                        <Button asChild variant="primary" size="sm">
                          <Link to={`/relawan?project_id=${project.id}`}>Daftar Jadi Relawan</Link>
                        </Button>
                      ) : null
                    }
                  />
                ) : (
                  <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                    {volunteers.map((volunteer) => {
                      const name = volunteer.user?.name ?? 'Relawan';
                      const statusMeta = VOLUNTEER_STATUS[volunteer.status] ?? VOLUNTEER_STATUS.pending;
                      return (
                        <li key={volunteer.id} className="flex items-center gap-3.5 p-4">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-sea"
                          >
                            {getInitials(name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">{name}</p>
                            <p className="mt-0.5 text-xs text-ink-muted">Bergabung {formatDate(volunteer.joined_at)}</p>
                          </div>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </TabsContent>
            </Tabs>
          </section>
        </div>

        {(otherProjectsQuery.isLoading || otherProjects.length > 0) && (
          <section className="mt-16 border-t border-border pt-12" aria-labelledby="other-campaigns-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="other-campaigns-heading"
                  className="font-display text-2xl font-bold tracking-[-0.02em] text-ink"
                >
                  Kegiatan Lainnya
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Dukungan lain di berbagai wilayah Nusantara yang juga terbuka hari ini.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/projects">
                  <span>Lihat Semua</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            <div className="mt-6">
              {otherProjectsQuery.isLoading ? (
                <SkeletonGroup label="Memuat kegiatan lainnya…" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  <SkeletonProjectCard />
                  <SkeletonProjectCard />
                  <SkeletonProjectCard />
                </SkeletonGroup>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {otherProjects.map((item) => (
                    <ProjectCard key={item.id} project={item} />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {showDonationModal && (
        <DonationModal
          open={showDonationModal}
          onOpenChange={setShowDonationModal}
          projectId={project.id}
          projectTitle={project.title}
          onClose={() => setShowDonationModal(false)}
          onSuccess={() => {
            projectQuery.refetch();
            donorsQuery.refetch();
          }}
        />
      )}
    </div>
  );
}
