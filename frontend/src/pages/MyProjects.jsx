import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  Clock,
  ExternalLink,
  FolderHeart,
  HandCoins,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import ConfirmModal from '../components/ConfirmModal';
import CreateCharityModal from '../components/CreateCharityModal';
import { CategoryImageFallback } from '../components/ProjectCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonGroup } from '../components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { api, getToken, projectImageUrl } from '../lib/api';
import { categoryLabel } from '../lib/categories';
import { formatDate, formatNumber, formatRupiah, progressPercent } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';

const FILTER_TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'approved', label: 'Tayang' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'rejected', label: 'Ditolak' },
];

const VALID_FILTERS = new Set(FILTER_TABS.map((t) => t.key));
const SKELETON_CARDS = [0, 1, 2];

const STATUS_META = {
  approved: { label: 'Tayang', variant: 'verified' },
  pending: { label: 'Menunggu Tinjauan', variant: 'pending' },
  rejected: { label: 'Ditolak', variant: 'rejected' },
};

/**
 * Menampilkan foto sampul 16:10 milik pemilik kegiatan termasuk saat masih
 * Menunggu Tinjauan atau Ditolak (endpoint memerlukan header Authorization).
 */
function OwnerProjectCover({ filename, status, category, title }) {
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
      width={640}
      height={400}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

function MyProjectsLoadingSkeleton() {
  return (
    <SkeletonGroup label="Memuat daftar galang dana…" className="space-y-6">
      <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
        <div className="space-y-2.5 p-5 sm:col-span-2">
          <Skeleton width={156} height={14} />
          <Skeleton width="66%" height={32} />
          <Skeleton width={190} height={12} />
        </div>
        {[0, 1, 2].map((cell) => (
          <div key={cell} className="space-y-2 border-t border-border p-5 lg:border-t-0">
            <Skeleton width={96} height={14} />
            <Skeleton width={48} height={30} />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton width={160} height={22} />
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <Skeleton key={tab.key} width={96} height={36} radius="9px" />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {SKELETON_CARDS.map((card) => (
          <article
            key={card}
            className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface md:flex-row"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-none md:w-64 md:shrink-0" />
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton width={88} height={22} radius="9999px" />
                <Skeleton width={76} height={14} />
                <Skeleton width={120} height={14} />
              </div>
              <Skeleton width="58%" height={22} />
              <Skeleton width="100%" height={8} radius="9999px" />
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <Skeleton width={220} height={14} />
                <div className="flex gap-2">
                  <Skeleton width={110} height={36} radius="9px" />
                  <Skeleton width={78} height={36} radius="9px" />
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </SkeletonGroup>
  );
}

export default function MyProjects() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const rawStatus = searchParams.get('status');
  const activeTab = VALID_FILTERS.has(rawStatus) ? rawStatus : 'semua';

  const projectsQuery = useQuery({
    queryKey: queryKeys.myProjects,
    queryFn: async () => {
      const { data } = await api.get('/projects/mine');
      return data ?? [];
    },
  });

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);

  const summary = useMemo(() => {
    let totalCollected = 0;
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    for (const project of projects) {
      totalCollected += Number(project.current_donation ?? 0);
      if (project.status === 'approved') approvedCount += 1;
      else if (project.status === 'pending') pendingCount += 1;
      else if (project.status === 'rejected') rejectedCount += 1;
    }

    return {
      total: projects.length,
      totalCollected,
      approvedCount,
      pendingCount,
      rejectedCount,
    };
  }, [projects]);

  const filtered = useMemo(
    () => (activeTab === 'semua' ? projects : projects.filter((project) => project.status === activeTab)),
    [projects, activeTab],
  );

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/projects/${id}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminProjectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
      ]);
      toast.success('Galang dana berhasil dihapus.');
      setToDelete(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Gagal menghapus galang dana.');
      setToDelete(null);
    },
  });

  const countForTab = (key) => {
    if (key === 'semua') return summary.total;
    if (key === 'approved') return summary.approvedCount;
    if (key === 'pending') return summary.pendingCount;
    return summary.rejectedCount;
  };

  const handleTabChange = (nextTab) => {
    if (!VALID_FILTERS.has(nextTab)) return;
    setSearchParams(nextTab === 'semua' ? {} : { status: nextTab });
  };

  return (
    <div className="min-h-full bg-canvas pb-12">
      <header className="border-b border-border bg-surface">
        <div className="container py-5 sm:py-6">
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <Link
              to="/"
              className="rounded-sm transition-[color] duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-ink-secondary">Galang Dana Saya</span>
          </nav>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 max-w-2xl space-y-1">
              <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">
                Galang Dana Saya
              </h1>
              <p className="text-sm text-ink-secondary">
                Kelola pengajuan kampanye, pantau dana terverifikasi, dan perbaiki pengajuan yang memerlukan revisi.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => setShowCreate(true)}
              className="shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajukan Galang Dana
            </Button>
          </div>
        </div>
      </header>

      <div className="container pt-6">
        {projectsQuery.isPending ? (
          <MyProjectsLoadingSkeleton />
        ) : projectsQuery.isError ? (
          <EmptyState
            tone="error"
            className="mx-auto max-w-lg"
            title="Daftar galang dana belum dapat dimuat"
            description={projectsQuery.error?.message || 'Periksa koneksi internetmu lalu coba muat ulang.'}
            action={
              <Button variant="outline" onClick={() => projectsQuery.refetch()}>
                Muat ulang
              </Button>
            }
          />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderHeart}
            className="mx-auto max-w-lg border-0 bg-transparent py-14"
            title="Kamu belum memiliki galang dana"
            description="Punya kegiatan sosial yang membutuhkan dukungan publik? Ajukan galang dana pertamamu untuk ditinjau tim admin."
            action={
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Buat Galang Dana Pertama
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            <section
              aria-labelledby="my-projects-summary-heading"
              className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x"
            >
              <div className="flex flex-col p-5 sm:col-span-2">
                <h2 id="my-projects-summary-heading" className="text-xs font-semibold text-ink-secondary">
                  Total Dana Terkumpul
                </h2>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none tracking-[-0.02em] text-ink tabular-nums sm:text-[1.75rem]">
                  {formatRupiah(summary.totalCollected)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted">
                  Akumulasi donasi terverifikasi dari {formatNumber(summary.total)} kampanye yang kamu ajukan.
                </p>
              </div>

              <div className="flex flex-col border-t border-border p-5 sm:border-r lg:border-t-0 lg:border-r-0">
                <span className="text-xs font-semibold text-ink-secondary">Tayang</span>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-verified-ink tabular-nums sm:text-[1.75rem]">
                  {formatNumber(summary.approvedCount)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted">Aktif menerima donasi</p>
              </div>

              <div className="flex flex-col border-t border-border p-5 lg:border-t-0">
                <span className="text-xs font-semibold text-ink-secondary">Menunggu Tinjauan</span>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-warning-ink tabular-nums sm:text-[1.75rem]">
                  {formatNumber(summary.pendingCount)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted">Dalam antrean admin</p>
              </div>

              <div className="flex flex-col border-t border-border p-5 sm:col-span-2 lg:col-span-1 lg:border-t-0">
                <span className="text-xs font-semibold text-ink-secondary">Ditolak</span>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-danger tabular-nums sm:text-[1.75rem]">
                  {formatNumber(summary.rejectedCount)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted">Dapat diedit &amp; diajukan ulang</p>
              </div>
            </section>

            <section aria-labelledby="my-projects-list-heading">
              <Tabs value={activeTab} onValueChange={handleTabChange} variant="pill">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2
                    id="my-projects-list-heading"
                    className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                  >
                    Daftar Kampanye
                  </h2>

                  <TabsList aria-label="Saring kampanye berdasarkan status">
                    {FILTER_TABS.map((tab) => (
                      <TabsTrigger key={tab.key} value={tab.key} className="group min-h-11 md:min-h-9">
                        <span>{tab.label}</span>
                        <span className="rounded-full bg-surface px-1.5 py-0.5 font-mono text-xs text-ink-secondary tabular-nums group-data-[state=active]:bg-surface-subtle group-data-[state=active]:text-sea">
                          {formatNumber(countForTab(tab.key))}
                        </span>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                {FILTER_TABS.map((tab) => (
                  <TabsContent key={tab.key} value={tab.key} forceMount className="mt-4 data-[state=inactive]:hidden">
                    {tab.key === activeTab ? (
                      filtered.length === 0 ? (
                        <EmptyState
                          compact
                          icon={FolderHeart}
                          className="mx-auto max-w-md border-0 bg-transparent py-10"
                          title="Tidak ada kampanye pada status ini"
                          description="Pilih filter status lain untuk melihat pengajuan galang danamu."
                          action={
                            <Button
                              size="sm"
                              variant="outline"
                              className="min-h-11 md:min-h-9"
                              onClick={() => handleTabChange('semua')}
                            >
                              Tampilkan semua kampanye
                            </Button>
                          }
                        />
                      ) : (
                        <div className="space-y-4">
                          {filtered.map((project) => {
                            const statusMeta = STATUS_META[project.status] ?? STATUS_META.pending;
                            const isApproved = project.status === 'approved';
                            const percent = progressPercent(project.current_donation, project.target_donation);

                            return (
                              <article
                                key={project.id}
                                className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[border-color] duration-150 ease-[var(--ease-atlas)] hover:border-border-strong md:flex-row"
                              >
                                <Link
                                  to={`/projects/${project.id}`}
                                  className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified md:w-64 lg:w-72"
                                >
                                  <OwnerProjectCover
                                    filename={project.image_url}
                                    status={project.status}
                                    category={project.category}
                                    title={project.title}
                                  />
                                </Link>

                                <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-5">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                                    <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
                                    <span className="font-medium text-ink-secondary">
                                      {categoryLabel(project.category)}
                                    </span>
                                    <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
                                    <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>
                                        Tenggat <span className="font-mono">{formatDate(project.deadline)}</span>
                                      </span>
                                    </span>
                                  </div>

                                  <h3 className="font-display text-lg font-bold leading-snug tracking-[-0.02em] text-ink sm:text-xl">
                                    <Link
                                      to={`/projects/${project.id}`}
                                      className="transition-[color] duration-150 hover:text-verified-ink hover:underline"
                                    >
                                      {project.title}
                                    </Link>
                                  </h3>

                                  {project.status === 'rejected' && project.rejection_reason ? (
                                    <div
                                      role="note"
                                      className="flex items-start gap-3 rounded-xl bg-danger-soft/80 p-3.5 text-sm text-ink"
                                    >
                                      <AlertTriangle
                                        className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                                        aria-hidden="true"
                                      />
                                      <div className="space-y-1">
                                        <strong className="block text-xs font-semibold text-danger">
                                          Alasan penolakan admin
                                        </strong>
                                        <p className="text-sm leading-relaxed text-ink">{project.rejection_reason}</p>
                                        <p className="text-xs text-ink-secondary">
                                          Perbaiki pengajuan melalui tombol Edit. Perubahan yang disimpan otomatis masuk
                                          kembali ke antrean tinjauan.
                                        </p>
                                      </div>
                                    </div>
                                  ) : null}

                                  {isApproved ? (
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                                        <span className="font-mono font-bold text-ink tabular-nums">
                                          {formatRupiah(project.current_donation)}
                                        </span>
                                        <span className="text-xs text-ink-muted tabular-nums">
                                          dari target{' '}
                                          <span className="font-mono">{formatRupiah(project.target_donation)}</span> (
                                          {percent}%)
                                        </span>
                                      </div>
                                      <div
                                        className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
                                        role="progressbar"
                                        aria-valuenow={percent}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-label={`Progres penggalangan dana ${project.title}`}
                                      >
                                        <div
                                          className="h-full w-full origin-left rounded-full bg-verified transition-[transform] duration-300 ease-[var(--ease-atlas)]"
                                          style={{ transform: `scaleX(${percent / 100})` }}
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                                        <Clock
                                          className={
                                            project.status === 'rejected'
                                              ? 'h-3.5 w-3.5 shrink-0 text-danger'
                                              : 'h-3.5 w-3.5 shrink-0 text-warning'
                                          }
                                          aria-hidden="true"
                                        />
                                        {project.status === 'rejected'
                                          ? 'Perlu diperbarui sebelum ditinjau ulang oleh admin'
                                          : 'Menunggu tinjauan admin sebelum tayang ke publik'}
                                      </span>
                                      <span className="text-ink-muted tabular-nums">
                                        Target{' '}
                                        <strong className="font-mono font-semibold text-ink">
                                          {formatRupiah(project.target_donation)}
                                        </strong>
                                      </span>
                                    </div>
                                  )}

                                  <div className="mt-auto flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                                      {isApproved ? (
                                        <>
                                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                                            <HandCoins
                                              className="h-3.5 w-3.5 shrink-0 text-verified"
                                              aria-hidden="true"
                                            />
                                            {formatNumber(project._count?.donations ?? 0)} donasi terverifikasi
                                          </span>
                                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                                            <Users className="h-3.5 w-3.5 shrink-0 text-sea" aria-hidden="true" />
                                            {formatNumber(project._count?.volunteers ?? 0)} relawan
                                          </span>
                                          <span className="inline-flex items-center gap-1 text-ink-muted">
                                            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                            Konten dikunci saat tayang
                                          </span>
                                        </>
                                      ) : (
                                        <span className="text-ink-muted">
                                          Belum tampil di direktori publik dan belum menerima donasi.
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      <Button asChild size="sm" variant="ghost" className="min-h-11 md:min-h-9">
                                        <Link to={`/projects/${project.id}`}>
                                          {isApproved ? 'Lihat Halaman' : 'Pratinjau'}
                                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                        </Link>
                                      </Button>

                                      {!isApproved ? (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="min-h-11 md:min-h-9"
                                          onClick={() => setEditing(project)}
                                        >
                                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                          Edit
                                        </Button>
                                      ) : null}

                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setToDelete(project)}
                                        className="min-h-11 text-danger hover:bg-danger-soft hover:text-danger md:min-h-9"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        Hapus
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )
                    ) : null}
                  </TabsContent>
                ))}
              </Tabs>
            </section>
          </div>
        )}
      </div>

      {showCreate || editing ? (
        <CreateCharityModal
          open={showCreate || Boolean(editing)}
          editData={editing}
          onClose={() => {
            setShowCreate(false);
            setEditing(null);
          }}
          onSuccess={() => {
            setShowCreate(false);
            setEditing(null);
          }}
        />
      ) : null}

      <ConfirmModal
        isOpen={Boolean(toDelete)}
        title="Hapus galang dana?"
        message={`“${toDelete?.title ?? ''}” akan dihapus permanen. Galang dana yang sudah memiliki riwayat donasi tidak dapat dihapus untuk menjaga audit.`}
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
