import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FolderHeart,
  HandHelping,
  LogIn,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CategoryImageFallback } from '../components/ProjectCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/DropdownMenu';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonGroup } from '../components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { cn } from '../lib/cn';
import { daysUntil, formatDate, formatDateTime, formatNumber, formatRupiahShort, progressPercent } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';
import { getProjectRegion } from '../lib/regions';

const VALID_TABS = new Set(['daftar', 'pendaftaran-saya']);

const STATUS_META = {
  accepted: { label: 'Diterima', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  rejected: { label: 'Ditolak', variant: 'rejected' },
};

const inputClass =
  'w-full min-h-11 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus-visible:border-verified focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified disabled:bg-surface-subtle disabled:text-ink-muted';

function getInitials(name = '?') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();
}

function CampaignThumb({ imageUrl, title }) {
  const [failed, setFailed] = useState(false);
  const src = !failed && imageUrl ? projectImageUrl(imageUrl) : null;

  if (!src) {
    return (
      <div
        className="flex h-12 w-[76px] shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-sea"
        aria-hidden="true"
      >
        <FolderHeart className="h-4 w-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title ? `Sampul ${title}` : ''}
      width={76}
      height={48}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-12 w-[76px] shrink-0 rounded-lg border border-border bg-surface-subtle object-cover"
    />
  );
}

function SelectedCampaignContext({ project }) {
  const [failed, setFailed] = useState(false);
  const region = getProjectRegion(project);
  const coverSrc = !failed && project.image_url ? projectImageUrl(project.image_url) : null;
  const percent = progressPercent(project.current_donation, project.target_donation);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg bg-surface-subtle sm:w-44">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={project.title}
              width={320}
              height={200}
              loading="lazy"
              onError={() => setFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <CategoryImageFallback category={project.category} label={project.title} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-sea">{region.label}</span>
            <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
            <span className="text-ink-muted">{categoryLabel(project.category)}</span>
          </div>

          <h2
            id="volunteer-directory-heading"
            className="font-display text-base font-bold leading-snug tracking-[-0.015em] text-ink sm:text-lg"
          >
            {project.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted tabular-nums">
            <span className="font-mono">{region.coords}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Tenggat <span className="font-mono">{formatDate(project.deadline)}</span>
              </span>
            </span>
          </div>

          <div className="pt-0.5">
            <Link
              to={`/projects/${project.id}`}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-sea transition-[color] duration-150 hover:text-verified-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified md:min-h-0"
            >
              Lihat detail kegiatan
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {project.description ? (
        <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">{project.description}</p>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums">
          <span className="font-mono font-semibold text-ink">{formatRupiahShort(project.current_donation)}</span>
          <span className="text-ink-muted">
            dari target <span className="font-mono">{formatRupiahShort(project.target_donation)}</span> ({percent}%)
          </span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres donasi ${project.title}`}
        >
          <div
            className="h-full w-full origin-left rounded-full bg-verified"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}

function MyApplicationsPanel({ myVolunteersQuery, onGoToRegister }) {
  if (myVolunteersQuery.isPending) {
    return (
      <SkeletonGroup
        label="Memuat daftar pendaftaran relawanmu…"
        className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface"
      >
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <Skeleton width={76} height={48} radius="8px" />
              <div className="space-y-2">
                <Skeleton width={220} height={16} />
                <Skeleton width={150} height={12} />
              </div>
            </div>
            <Skeleton width={92} height={24} radius="9999px" />
          </div>
        ))}
      </SkeletonGroup>
    );
  }

  if (myVolunteersQuery.isError) {
    return (
      <EmptyState
        tone="error"
        className="mx-auto max-w-lg"
        title="Daftar pendaftaran belum dapat dimuat"
        description={myVolunteersQuery.error?.message || 'Periksa koneksi internetmu lalu coba muat ulang.'}
        action={
          <Button variant="outline" onClick={() => myVolunteersQuery.refetch()}>
            Muat ulang
          </Button>
        }
      />
    );
  }

  const applications = myVolunteersQuery.data ?? [];

  if (applications.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        className="mx-auto max-w-lg border-0 bg-transparent"
        title="Belum ada pendaftaran relawan"
        description="Kamu belum mendaftar ke kegiatan mana pun. Pilih kampanye sosial aktif untuk mulai berkontribusi."
        action={
          <Button variant="primary" onClick={onGoToRegister}>
            Cari Kegiatan Relawan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        }
      />
    );
  }

  return (
    <section aria-labelledby="my-applications-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="my-applications-heading" className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
          Riwayat Pendaftaran Saya
        </h2>
        <span className="text-xs text-ink-muted tabular-nums">{formatNumber(applications.length)} pendaftaran</span>
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {applications.map((item) => {
          const statusMeta = STATUS_META[item.status] ?? STATUS_META.pending;

          return (
            <li key={item.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <CampaignThumb imageUrl={item.project?.image_url} title={item.project?.title} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="font-display text-base font-bold leading-snug text-ink">
                    {item.project?.id ? (
                      <Link
                        to={`/projects/${item.project.id}`}
                        className="transition-[color] duration-150 hover:text-verified-ink hover:underline"
                      >
                        {item.project.title}
                      </Link>
                    ) : (
                      <span>{item.project?.title ?? 'Kegiatan tidak diketahui'}</span>
                    )}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted tabular-nums">
                    <span>
                      Daftar <span className="font-mono">{formatDateTime(item.joined_at)}</span>
                    </span>
                    {item.project?.deadline ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Tenggat <span className="font-mono">{formatDate(item.project.deadline)}</span>
                        </span>
                      </span>
                    ) : null}
                  </div>

                  {item.reason ? (
                    <p className="text-sm leading-relaxed text-ink-secondary">&ldquo;{item.reason}&rdquo;</p>
                  ) : null}

                  <p className="text-xs text-ink-muted">
                    {item.status === 'accepted'
                      ? 'Pendaftaranmu diterima. Tim akan menghubungi melalui WhatsApp yang terdaftar.'
                      : item.status === 'rejected'
                        ? 'Pendaftaran kali ini belum dapat diterima. Kamu dapat mendaftar pada kegiatan lainnya.'
                        : 'Pendaftaran sedang menunggu tinjauan dari admin.'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-2">
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                {item.project?.id ? (
                  <Button asChild size="sm" variant="ghost" className="min-h-11 md:min-h-9">
                    <Link to={`/projects/${item.project.id}`}>
                      Detail
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function VolunteerPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedProjectId = searchParams.get('project_id') ?? '';
  const rawTab = searchParams.get('tab');
  const activeTab = user && VALID_TABS.has(rawTab) ? rawTab : 'daftar';

  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const projectRef = useRef(null);
  const phoneRef = useRef(null);
  const reasonRef = useRef(null);
  const errorAlertRef = useRef(null);

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects({ limit: 50 }),
    queryFn: async () => {
      const { data } = await api.get('/projects?limit=50', { auth: false });
      return data ?? [];
    },
  });

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const selectedProject = useMemo(
    () => projects.find((project) => String(project.id) === String(selectedProjectId)) ?? null,
    [projects, selectedProjectId],
  );

  const publicVolunteersQuery = useQuery({
    queryKey: queryKeys.volunteers(selectedProjectId),
    queryFn: async () => {
      const { data } = await api.get(`/volunteers?project_id=${encodeURIComponent(selectedProjectId)}`, {
        auth: false,
      });
      return data ?? [];
    },
    enabled: Boolean(selectedProjectId),
  });

  const myVolunteersQuery = useQuery({
    queryKey: queryKeys.myVolunteers,
    queryFn: async () => {
      const { data } = await api.get('/volunteers/me');
      return data ?? [];
    },
    enabled: Boolean(user),
  });

  const myApplications = useMemo(() => myVolunteersQuery.data ?? [], [myVolunteersQuery.data]);
  const existingApplication = useMemo(
    () =>
      selectedProjectId ? myApplications.find((item) => String(item.project_id) === String(selectedProjectId)) : null,
    [myApplications, selectedProjectId],
  );

  const selectedDaysLeft = selectedProject ? daysUntil(selectedProject.deadline) : null;
  const isSelectedExpired = selectedDaysLeft !== null && selectedDaysLeft < 0;

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || (key === 'tab' && val === 'daftar')) next.delete(key);
      else next.set(key, val);
    });
    setSearchParams(next);
  };

  const handleProjectChange = (nextId) => {
    updateParams({ project_id: nextId });
    setFormError('');
    setFieldErrors((prev) => ({ ...prev, project_id: '' }));
  };

  const handleTabChange = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    updateParams({ tab: nextTab });
  };

  const redirectTarget = selectedProjectId
    ? `/relawan?project_id=${encodeURIComponent(selectedProjectId)}`
    : '/relawan';
  const loginHref = `/login?redirect=${encodeURIComponent(redirectTarget)}`;

  const focusField = (key) => {
    const map = { project_id: projectRef, phone: phoneRef, reason: reasonRef };
    const target = map[key]?.current ?? errorAlertRef.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (typeof target.focus === 'function') target.focus();
    }
  };

  const joinMutation = useMutation({
    mutationFn: (payload) => api.post('/volunteers', payload),
    onSuccess: async (_res, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.volunteers(variables.project_id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myVolunteers }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminVolunteersAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
      ]);
      setPhone('');
      setReason('');
      setFormError('');
      setFieldErrors({});
      toast.success('Pendaftaran relawan terkirim dan sedang ditinjau admin.');
    },
    onError: (err) => {
      const nextErrors = err.errors ?? {};
      setFormError(err.message || 'Gagal mengirim pendaftaran relawan.');
      setFieldErrors(nextErrors);
      const firstKey = ['project_id', 'phone', 'reason'].find((key) => Boolean(nextErrors[key]));
      requestAnimationFrame(() => focusField(firstKey));
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!user) {
      navigate(loginHref);
      return;
    }

    setFormError('');
    const nextErrors = {};

    if (!selectedProjectId) {
      nextErrors.project_id = 'Pilih kegiatan tujuan terlebih dahulu.';
    }
    if (!phone.trim()) {
      nextErrors.phone = 'Nomor WhatsApp aktif wajib diisi.';
    }
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 10) {
      nextErrors.reason = 'Ceritakan alasan bergabung minimal 10 karakter.';
    } else if (trimmedReason.length > 1000) {
      nextErrors.reason = 'Alasan bergabung maksimal 1000 karakter.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const firstKey = ['project_id', 'phone', 'reason'].find((key) => Boolean(nextErrors[key]));
      requestAnimationFrame(() => focusField(firstKey));
      return;
    }

    setFieldErrors({});
    joinMutation.mutate({
      project_id: selectedProjectId,
      phone: phone.trim(),
      reason: trimmedReason,
    });
  };

  const publicVolunteers = publicVolunteersQuery.data ?? [];
  const otherProjects = useMemo(
    () =>
      selectedProject
        ? projects.filter((project) => String(project.id) !== String(selectedProject.id)).slice(0, 3)
        : [],
    [projects, selectedProject],
  );
  const formDisabled = !user || Boolean(existingApplication) || isSelectedExpired || joinMutation.isPending;

  const registerAndDirectoryView = (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <section
        aria-labelledby="volunteer-form-heading"
        className="min-w-0 rounded-xl border border-border bg-surface p-5 sm:p-6 lg:col-span-6"
      >
        <div className="mb-5 space-y-1">
          <h2 id="volunteer-form-heading" className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
            Kirim Pendaftaran Relawan
          </h2>
          <p className="text-sm text-ink-secondary">
            Pilih kegiatan aktif lalu ceritakan kontribusi yang dapat kamu berikan.
          </p>
        </div>

        {!user ? (
          <div className="mb-5 flex flex-col gap-3 rounded-xl bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-ink">
              <LogIn className="mt-0.5 h-4 w-4 shrink-0 text-sea" aria-hidden="true" />
              <div>
                <strong className="block font-semibold text-ink">Masuk untuk mendaftar</strong>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  Kamu dapat menelusuri kegiatan dan daftar relawan sekarang. Masuk ke akunmu untuk mengirim
                  pendaftaran.
                </p>
              </div>
            </div>
            <Button
              asChild
              size="sm"
              variant="primary"
              className="min-h-11 shrink-0 self-start sm:self-center md:min-h-9"
            >
              <Link to={loginHref}>Masuk</Link>
            </Button>
          </div>
        ) : null}

        {existingApplication ? (
          <div className="mb-5 flex flex-col gap-3 rounded-xl bg-verified-soft/75 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-verified" aria-hidden="true" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold text-ink">Kamu sudah mendaftar di kegiatan ini</strong>
                  <Badge variant={(STATUS_META[existingApplication.status] ?? STATUS_META.pending).variant}>
                    {(STATUS_META[existingApplication.status] ?? STATUS_META.pending).label}
                  </Badge>
                </div>
                <p className="text-xs text-ink-secondary">
                  Pantau perkembangan status pendaftaranmu di tab Pendaftaran Saya.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="min-h-11 md:min-h-9"
              onClick={() => handleTabChange('pendaftaran-saya')}
            >
              Lihat Status
            </Button>
          </div>
        ) : null}

        {formError ? (
          <div
            ref={errorAlertRef}
            tabIndex={-1}
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="volunteer-project" className="block text-sm font-semibold text-ink">
              Kegiatan yang dipilih <span className="text-danger">*</span>
            </label>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  ref={projectRef}
                  id="volunteer-project"
                  type="button"
                  disabled={projectsQuery.isPending}
                  aria-invalid={Boolean(fieldErrors.project_id)}
                  aria-describedby={fieldErrors.project_id ? 'volunteer-project-error' : undefined}
                  className={cn(
                    inputClass,
                    'flex items-center justify-between gap-2 text-left',
                    fieldErrors.project_id && 'border-danger',
                  )}
                >
                  <span className={cn('min-w-0 flex-1 truncate', !selectedProject && 'text-ink-muted')}>
                    {projectsQuery.isPending
                      ? 'Memuat daftar kegiatan…'
                      : selectedProject
                        ? selectedProject.title
                        : 'Pilih kegiatan tujuan…'}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="start"
                className="max-h-72 w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto"
              >
                {projects.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-ink-muted">Belum ada kegiatan aktif tersedia.</div>
                ) : (
                  projects.map((project) => {
                    const isSelected = String(project.id) === String(selectedProjectId);
                    const region = getProjectRegion(project);

                    return (
                      <DropdownMenuItem
                        key={project.id}
                        onSelect={() => handleProjectChange(project.id)}
                        className="items-start justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{project.title}</span>
                          <span className="mt-0.5 block text-xs text-ink-muted tabular-nums">
                            {region.shortLabel}, tenggat {formatDate(project.deadline)}
                          </span>
                        </div>
                        {isSelected ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                        ) : null}
                      </DropdownMenuItem>
                    );
                  })
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {projectsQuery.isError ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-danger">
                <span>Daftar kegiatan belum dapat dimuat.</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-11 md:min-h-9"
                  onClick={() => projectsQuery.refetch()}
                >
                  Coba lagi
                </Button>
              </div>
            ) : null}

            {fieldErrors.project_id ? (
              <p id="volunteer-project-error" className="text-xs font-medium text-danger">
                {fieldErrors.project_id}
              </p>
            ) : null}

            {isSelectedExpired ? (
              <p className="rounded-lg bg-warning-soft/80 px-3 py-2 text-xs font-medium text-warning-ink">
                Tenggat kegiatan ini telah berakhir sehingga pendaftaran relawan sudah ditutup.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="volunteer-phone" className="block text-sm font-semibold text-ink">
              Nomor WhatsApp aktif <span className="text-danger">*</span>
            </label>
            <input
              ref={phoneRef}
              id="volunteer-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              spellCheck={false}
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
              }}
              placeholder="Contoh: 081234567890…"
              disabled={formDisabled}
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? 'volunteer-phone-error' : 'volunteer-phone-help'}
              required
              className={cn(inputClass, 'font-mono tabular-nums', fieldErrors.phone && 'border-danger')}
            />
            {fieldErrors.phone ? (
              <p id="volunteer-phone-error" className="text-xs font-medium text-danger">
                {fieldErrors.phone}
              </p>
            ) : (
              <p id="volunteer-phone-help" className="text-xs text-ink-muted">
                Digunakan untuk koordinasi tim setelah pendaftaranmu diterima admin.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="volunteer-reason" className="text-sm font-semibold text-ink">
                Alasan &amp; pengalaman <span className="text-danger">*</span>
              </label>
              <span className="font-mono text-xs text-ink-muted tabular-nums">{reason.length}/1000</span>
            </div>
            <textarea
              ref={reasonRef}
              id="volunteer-reason"
              name="reason"
              rows={5}
              minLength={10}
              maxLength={1000}
              autoComplete="off"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (fieldErrors.reason) setFieldErrors((prev) => ({ ...prev, reason: '' }));
              }}
              placeholder="Ceritakan motivasi, keahlian, atau waktu luang yang dapat kamu kontribusikan…"
              disabled={formDisabled}
              aria-invalid={Boolean(fieldErrors.reason)}
              aria-describedby={fieldErrors.reason ? 'volunteer-reason-error' : 'volunteer-reason-help'}
              required
              className={cn(inputClass, 'min-h-[124px] resize-y', fieldErrors.reason && 'border-danger')}
            />
            {fieldErrors.reason ? (
              <p id="volunteer-reason-error" className="text-xs font-medium text-danger">
                {fieldErrors.reason}
              </p>
            ) : (
              <p id="volunteer-reason-help" className="text-xs text-ink-muted">
                Minimal 10 karakter. Fokus pada peran atau bantuan praktis yang bisa kamu lakukan.
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            {user ? (
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={Boolean(existingApplication) || isSelectedExpired || joinMutation.isPending}
                className="w-full"
              >
                {joinMutation.isPending ? (
                  'Mengirim Pendaftaran…'
                ) : (
                  <>
                    Kirim Pendaftaran Relawan
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            ) : (
              <Button asChild variant="primary" size="md" className="w-full">
                <Link to={loginHref}>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Masuk untuk Mendaftar Relawan
                </Link>
              </Button>
            )}

            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
              <span>
                Nomor WhatsApp dan alasan pendaftaran hanya dilihat admin untuk peninjauan dan tidak ditampilkan di
                direktori publik.
              </span>
            </p>
          </div>
        </form>
      </section>

      <section
        aria-labelledby="volunteer-directory-heading"
        className="min-w-0 rounded-xl border border-border bg-surface p-5 sm:p-6 lg:col-span-6"
      >
        {selectedProject ? (
          <>
            <SelectedCampaignContext project={selectedProject} />

            <div className="mt-5 border-t border-border pt-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold tracking-[-0.015em] text-ink">Relawan Terdaftar</h3>
                {!publicVolunteersQuery.isPending && !publicVolunteersQuery.isError ? (
                  <Badge variant="neutral" className="shrink-0 tabular-nums">
                    {formatNumber(publicVolunteers.length)} relawan
                  </Badge>
                ) : null}
              </div>

              {publicVolunteersQuery.isPending ? (
                <SkeletonGroup label="Memuat direktori relawan…" className="divide-y divide-border">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Skeleton width={40} height={40} radius="9999px" className="shrink-0" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <Skeleton width="54%" height={15} />
                          <Skeleton width="34%" height={12} />
                        </div>
                      </div>
                      <Skeleton width={76} height={22} radius="9999px" />
                    </div>
                  ))}
                </SkeletonGroup>
              ) : publicVolunteersQuery.isError ? (
                <EmptyState
                  compact
                  tone="error"
                  className="border-0 bg-danger-soft/60"
                  title="Direktori relawan gagal dimuat"
                  description={
                    publicVolunteersQuery.error?.message || 'Periksa koneksi internetmu lalu coba muat ulang.'
                  }
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-11 md:min-h-9"
                      onClick={() => publicVolunteersQuery.refetch()}
                    >
                      Muat ulang
                    </Button>
                  }
                />
              ) : publicVolunteers.length === 0 ? (
                <EmptyState
                  compact
                  icon={Users}
                  className="border-0 bg-canvas/60"
                  title="Belum ada relawan terdaftar"
                  description="Kegiatan ini masih terbuka bagi relawan. Pendaftaranmu dapat menjadi yang pertama."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {publicVolunteers.map((volunteer) => {
                    const statusMeta = STATUS_META[volunteer.status] ?? STATUS_META.pending;
                    const displayName = volunteer.user?.name ?? 'Relawan';

                    return (
                      <li
                        key={volunteer.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle font-display text-xs font-bold text-sea"
                          >
                            {getInitials(displayName)}
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">{displayName}</span>
                            <span className="block text-xs text-ink-muted tabular-nums">
                              Daftar <span className="font-mono">{formatDate(volunteer.joined_at)}</span>
                            </span>
                          </div>
                        </div>
                        <Badge variant={statusMeta.variant} className="shrink-0">
                          {statusMeta.label}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {otherProjects.length > 0 ? (
              <div className="mt-5 border-t border-border pt-5">
                <h3 className="mb-2.5 text-xs font-semibold text-ink-secondary">Kegiatan terbuka lainnya</h3>
                <ul className="divide-y divide-border">
                  {otherProjects.map((project) => {
                    const region = getProjectRegion(project);

                    return (
                      <li key={project.id}>
                        <button
                          type="button"
                          onClick={() => handleProjectChange(project.id)}
                          className="group flex min-h-11 w-full items-center justify-between gap-3 py-2.5 text-left transition-[background-color] duration-150 first:pt-1 last:pb-0 hover:bg-canvas/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink transition-[color] duration-150 group-hover:text-verified-ink">
                              {project.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-ink-muted tabular-nums">
                              {region.shortLabel}, tenggat{' '}
                              <span className="font-mono">{formatDate(project.deadline)}</span>
                            </span>
                          </div>
                          <ChevronRight
                            className="h-4 w-4 shrink-0 text-ink-muted transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-sea"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <h2
                id="volunteer-directory-heading"
                className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
              >
                Direktori Relawan Kegiatan
              </h2>
              <p className="text-sm text-ink-secondary">
                Pilih salah satu kegiatan aktif di bawah ini untuk meninjau konteks kegiatan dan daftar relawannya.
              </p>
            </div>

            {projectsQuery.isPending ? (
              <SkeletonGroup label="Memuat daftar kegiatan…" className="divide-y divide-border">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-1">
                    <Skeleton width={76} height={48} radius="8px" className="shrink-0" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton width="72%" height={15} />
                      <Skeleton width="44%" height={12} />
                    </div>
                  </div>
                ))}
              </SkeletonGroup>
            ) : projects.length === 0 ? (
              <EmptyState
                compact
                icon={Users}
                className="border-0 bg-canvas/60"
                title="Belum ada kegiatan aktif"
                description="Kegiatan sosial aktif yang membuka pendaftaran relawan akan muncul di sini."
              />
            ) : (
              <ul className="divide-y divide-border">
                {projects.slice(0, 5).map((project) => {
                  const region = getProjectRegion(project);

                  return (
                    <li key={project.id}>
                      <button
                        type="button"
                        onClick={() => handleProjectChange(project.id)}
                        className="group flex w-full items-center justify-between gap-3 py-3 text-left transition-[background-color] duration-150 first:pt-1 last:pb-1 hover:bg-canvas/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <CampaignThumb imageUrl={project.image_url} title={project.title} />
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink transition-[color] duration-150 group-hover:text-verified-ink">
                              {project.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-ink-muted tabular-nums">
                              {region.shortLabel}, tenggat{' '}
                              <span className="font-mono">{formatDate(project.deadline)}</span>
                            </span>
                          </div>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-ink-muted transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-sea"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );

  const headerTop = (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
        <Link
          to="/"
          className="rounded-sm transition-[color] duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
        >
          Beranda
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-ink-secondary">Relawan</span>
      </nav>

      <div className="flex flex-col gap-3 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-2xl space-y-1">
          <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">
            Relawan CareConnect
          </h1>
          <p className="text-sm text-ink-secondary">
            Sumbangkan waktu dan keahlianmu untuk kegiatan sosial aktif, lalu pantau status pendaftaranmu di sini.
          </p>
        </div>

        <p className="inline-flex items-center gap-2 text-xs text-ink-muted">
          <ShieldCheck className="h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
          <span>Kontak WhatsApp bersifat privat dan hanya digunakan untuk koordinasi tim.</span>
        </p>
      </div>
    </>
  );

  return (
    <div className="min-h-full bg-canvas pb-12">
      {user ? (
        <Tabs value={activeTab} onValueChange={handleTabChange} variant="underline">
          <header className="border-b border-border bg-surface">
            <div className="container pt-5 sm:pt-6">
              {headerTop}
              <div className="-mb-px">
                <TabsList className="border-b-0" aria-label="Menu halaman relawan">
                  <TabsTrigger value="daftar">
                    <HandHelping className="h-4 w-4" aria-hidden="true" />
                    <span>Daftar &amp; Direktori</span>
                  </TabsTrigger>
                  <TabsTrigger value="pendaftaran-saya">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    <span>Pendaftaran Saya</span>
                    {myApplications.length > 0 ? (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-bold leading-none text-sea tabular-nums">
                        {formatNumber(myApplications.length)}
                      </span>
                    ) : null}
                  </TabsTrigger>
                </TabsList>
              </div>
            </div>
          </header>

          <div className="container pt-6">
            <TabsContent value="daftar" className="mt-0">
              {registerAndDirectoryView}
            </TabsContent>
            <TabsContent value="pendaftaran-saya" className="mt-0">
              <MyApplicationsPanel
                myVolunteersQuery={myVolunteersQuery}
                onGoToRegister={() => handleTabChange('daftar')}
              />
            </TabsContent>
          </div>
        </Tabs>
      ) : (
        <>
          <header className="border-b border-border bg-surface">
            <div className="container pt-5 sm:pt-6">{headerTop}</div>
          </header>
          <div className="container pt-6">{registerAndDirectoryView}</div>
        </>
      )}
    </div>
  );
}
