import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock, FileImage, FolderHeart, HeartHandshake, MessageSquareQuote } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProofViewer from '../components/ProofViewer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonGroup, SkeletonTableRow } from '../components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { useAuth } from '../hooks/useAuth';
import { api, projectImageUrl } from '../lib/api';
import { formatDateTime, formatNumber, formatRupiah } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';

const FILTER_TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'success', label: 'Terverifikasi' },
  { key: 'failed', label: 'Ditolak' },
];

const VALID_FILTERS = new Set(FILTER_TABS.map((t) => t.key));
const SKELETON_ROWS = [0, 1, 2, 3];

const STATUS_META = {
  success: { label: 'Terverifikasi', variant: 'verified' },
  pending: { label: 'Menunggu', variant: 'pending' },
  failed: { label: 'Ditolak', variant: 'rejected' },
};

function CampaignThumb({ imageUrl, title }) {
  const [failed, setFailed] = useState(false);
  const src = !failed && imageUrl ? projectImageUrl(imageUrl) : null;

  if (!src) {
    return (
      <div
        className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-sea"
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
      width={64}
      height={44}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-11 w-16 shrink-0 rounded-lg border border-border bg-surface-subtle object-cover"
    />
  );
}

function RiwayatLoadingSkeleton() {
  return (
    <SkeletonGroup label="Memuat riwayat donasi…" className="space-y-6">
      <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-4 md:divide-x md:divide-y-0">
        <div className="space-y-2.5 p-5 md:col-span-2">
          <Skeleton width={160} height={14} />
          <Skeleton width="64%" height={32} />
          <Skeleton width={210} height={12} />
        </div>
        <div className="space-y-2.5 p-5">
          <Skeleton width={110} height={14} />
          <Skeleton width={56} height={30} />
          <Skeleton width={140} height={12} />
        </div>
        <div className="space-y-2.5 p-5">
          <Skeleton width={132} height={14} />
          <Skeleton width={56} height={30} />
          <Skeleton width={150} height={12} />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <Skeleton width={140} height={20} />
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => (
              <Skeleton key={tab.key} width={96} height={34} radius="9px" />
            ))}
          </div>
        </div>
        <div className="hidden md:block">
          {SKELETON_ROWS.map((row) => (
            <SkeletonTableRow key={row} widths={['40%', '16%', '14%', '16%', '12%']} />
          ))}
        </div>
        <div className="divide-y divide-border md:hidden">
          {[0, 1, 2].map((card) => (
            <div key={card} className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                <Skeleton width={64} height={44} radius="8px" />
                <div className="flex-1 space-y-2">
                  <Skeleton width="76%" height={16} />
                  <Skeleton width={110} height={12} />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <Skeleton width={112} height={18} />
                <Skeleton width={96} height={34} radius="9px" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}

export default function RiwayatDonasi() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewingProof, setViewingProof] = useState(null);

  const rawStatus = searchParams.get('status');
  const activeTab = VALID_FILTERS.has(rawStatus) ? rawStatus : 'semua';

  const donationsQuery = useQuery({
    queryKey: queryKeys.myDonations,
    queryFn: async () => {
      const { data } = await api.get('/donations');
      return data ?? [];
    },
  });

  const donations = useMemo(() => donationsQuery.data ?? [], [donationsQuery.data]);

  const summary = useMemo(() => {
    let verifiedTotal = 0;
    let verifiedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    for (const donation of donations) {
      if (donation.status === 'success') {
        verifiedTotal += Number(donation.amount ?? 0);
        verifiedCount += 1;
      } else if (donation.status === 'pending') {
        pendingCount += 1;
      } else if (donation.status === 'failed') {
        rejectedCount += 1;
      }
    }

    return {
      total: donations.length,
      verifiedTotal,
      verifiedCount,
      pendingCount,
      rejectedCount,
    };
  }, [donations]);

  const filtered = useMemo(
    () => (activeTab === 'semua' ? donations : donations.filter((donation) => donation.status === activeTab)),
    [donations, activeTab],
  );

  const countForTab = (key) => {
    if (key === 'semua') return summary.total;
    if (key === 'success') return summary.verifiedCount;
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
            <span className="font-medium text-ink-secondary">Riwayat Donasi</span>
          </nav>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 max-w-2xl space-y-1">
              <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">
                Riwayat Donasi
              </h1>
              <p className="text-sm text-ink-secondary">
                Pantau status verifikasi, nominal kontribusi, dan bukti transfer dari seluruh donasi yang kamu kirim.
              </p>
            </div>

            <Button asChild variant="primary" size="md" className="shrink-0 self-start sm:self-auto">
              <Link to="/projects">
                Jelajahi Kegiatan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="container pt-6">
        {donationsQuery.isPending ? (
          <RiwayatLoadingSkeleton />
        ) : donationsQuery.isError ? (
          <EmptyState
            tone="error"
            className="mx-auto max-w-lg"
            title="Riwayat donasi belum dapat dimuat"
            description={donationsQuery.error?.message || 'Periksa koneksi internetmu lalu coba muat ulang.'}
            action={
              <Button variant="outline" onClick={() => donationsQuery.refetch()}>
                Muat ulang
              </Button>
            }
          />
        ) : donations.length === 0 ? (
          <EmptyState
            icon={HeartHandshake}
            className="mx-auto max-w-lg border-0 bg-transparent py-14"
            title="Belum ada catatan donasi"
            description="Pilih kampanye sosial yang ingin kamu dukung. Setiap transaksi beserta bukti transfernya akan tersimpan rapi di sini."
            action={
              <Button asChild variant="primary">
                <Link to="/projects">Jelajahi Kegiatan</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            <section
              aria-labelledby="riwayat-summary-heading"
              className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-4 md:divide-x md:divide-y-0"
            >
              <div className="flex flex-col p-5 md:col-span-2">
                <h2 id="riwayat-summary-heading" className="text-xs font-semibold text-ink-secondary">
                  Total Donasi Terverifikasi
                </h2>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none tracking-[-0.02em] text-ink tabular-nums sm:text-[1.75rem]">
                  {formatRupiah(summary.verifiedTotal)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted">
                  Hanya transaksi berstatus terverifikasi yang dihitung ke total kontribusi.
                </p>
              </div>

              <div className="flex flex-col p-5">
                <span className="text-xs font-semibold text-ink-secondary">Total Transaksi</span>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
                  {formatNumber(summary.total)}
                </p>
                <p className="mt-auto pt-3 text-xs text-ink-muted tabular-nums">
                  {formatNumber(summary.verifiedCount)} terverifikasi, {formatNumber(summary.rejectedCount)} ditolak
                </p>
              </div>

              <div className="flex flex-col p-5">
                <span className="text-xs font-semibold text-ink-secondary">Menunggu Verifikasi</span>
                <p className="mt-2.5 font-mono text-2xl font-bold leading-none text-ink tabular-nums sm:text-[1.75rem]">
                  {formatNumber(summary.pendingCount)}
                </p>
                <p className="mt-auto inline-flex items-center gap-1.5 pt-3 text-xs text-ink-muted">
                  {summary.pendingCount > 0 ? (
                    <>
                      <Clock className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                      <span>Sedang diperiksa oleh admin</span>
                    </>
                  ) : (
                    <span>Semua transaksi selesai ditinjau</span>
                  )}
                </p>
              </div>
            </section>

            <section
              aria-labelledby="riwayat-ledger-heading"
              className="overflow-hidden rounded-xl border border-border bg-surface"
            >
              <Tabs value={activeTab} onValueChange={handleTabChange} variant="pill">
                <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-baseline gap-2.5">
                    <h2
                      id="riwayat-ledger-heading"
                      className="font-display text-base font-bold tracking-[-0.015em] text-ink"
                    >
                      Daftar Transaksi
                    </h2>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {formatNumber(filtered.length)} ditampilkan
                    </span>
                  </div>

                  <TabsList aria-label="Saring transaksi berdasarkan status">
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
                  <TabsContent key={tab.key} value={tab.key} forceMount className="mt-0 data-[state=inactive]:hidden">
                    {tab.key === activeTab ? (
                      filtered.length === 0 ? (
                        <div className="p-6">
                          <EmptyState
                            compact
                            icon={HeartHandshake}
                            className="mx-auto max-w-md border-0 bg-transparent"
                            title="Tidak ada transaksi pada status ini"
                            description="Pilih filter status lain untuk melihat catatan donasimu."
                            action={
                              <Button
                                size="sm"
                                variant="outline"
                                className="min-h-11 md:min-h-9"
                                onClick={() => handleTabChange('semua')}
                              >
                                Tampilkan semua transaksi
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
                                    Tanggal
                                  </th>
                                  <th scope="col" className="px-4 py-3">
                                    Status
                                  </th>
                                  <th scope="col" className="px-4 py-3 text-right">
                                    Nominal
                                  </th>
                                  <th scope="col" className="px-5 py-3 text-right">
                                    Bukti Transfer
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {filtered.map((donation) => {
                                  const statusMeta = STATUS_META[donation.status] ?? STATUS_META.pending;

                                  return (
                                    <tr
                                      key={donation.id}
                                      className="transition-[background-color] duration-150 hover:bg-canvas/60"
                                    >
                                      <td className="max-w-[380px] px-5 py-3.5 align-middle">
                                        <div className="flex items-center gap-3.5">
                                          <CampaignThumb
                                            imageUrl={donation.project?.image_url}
                                            title={donation.project?.title}
                                          />
                                          <div className="min-w-0 flex-1">
                                            {donation.project?.id ? (
                                              <Link
                                                to={`/projects/${donation.project.id}`}
                                                className="line-clamp-1 font-semibold text-ink transition-[color] duration-150 hover:text-verified-ink hover:underline"
                                              >
                                                {donation.project.title}
                                              </Link>
                                            ) : (
                                              <span className="font-semibold text-ink">
                                                {donation.project?.title ?? 'Kampanye tidak diketahui'}
                                              </span>
                                            )}

                                            {donation.message ? (
                                              <p
                                                className="mt-1 flex items-start gap-1.5 text-xs text-ink-secondary"
                                                title={donation.message}
                                              >
                                                <MessageSquareQuote
                                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted"
                                                  aria-hidden="true"
                                                />
                                                <span className="line-clamp-2">{donation.message}</span>
                                              </p>
                                            ) : null}
                                          </div>
                                        </div>
                                      </td>

                                      <td className="whitespace-nowrap px-4 py-3.5 align-middle font-mono text-xs text-ink-muted tabular-nums">
                                        {formatDateTime(donation.created_at)}
                                      </td>

                                      <td className="px-4 py-3.5 align-middle">
                                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                                      </td>

                                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle font-mono font-semibold text-ink tabular-nums">
                                        {formatRupiah(donation.amount)}
                                      </td>

                                      <td className="whitespace-nowrap px-5 py-3.5 text-right align-middle">
                                        {donation.proof_image ? (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              setViewingProof({
                                                filename: donation.proof_image,
                                                amount: donation.amount,
                                                statusLabel: statusMeta.label,
                                                statusVariant: statusMeta.variant,
                                              })
                                            }
                                          >
                                            <FileImage className="h-4 w-4" aria-hidden="true" />
                                            Lihat Bukti
                                          </Button>
                                        ) : (
                                          <span className="text-ink-muted">
                                            <span aria-hidden="true">&mdash;</span>
                                            <span className="sr-only">Tidak ada lampiran</span>
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <div className="divide-y divide-border md:hidden">
                            {filtered.map((donation) => {
                              const statusMeta = STATUS_META[donation.status] ?? STATUS_META.pending;

                              return (
                                <article key={donation.id} className="space-y-3 p-4">
                                  <div className="flex items-start gap-3">
                                    <CampaignThumb
                                      imageUrl={donation.project?.image_url}
                                      title={donation.project?.title}
                                    />
                                    <div className="min-w-0 flex-1">
                                      {donation.project?.id ? (
                                        <Link
                                          to={`/projects/${donation.project.id}`}
                                          className="line-clamp-2 font-display text-base font-bold leading-snug text-ink hover:text-verified-ink"
                                        >
                                          {donation.project.title}
                                        </Link>
                                      ) : (
                                        <span className="font-display text-base font-bold text-ink">
                                          {donation.project?.title ?? 'Kampanye tidak diketahui'}
                                        </span>
                                      )}
                                      <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
                                        {formatDateTime(donation.created_at)}
                                      </p>
                                    </div>
                                  </div>

                                  {donation.message ? (
                                    <p className="text-xs leading-relaxed text-ink-secondary">
                                      &ldquo;{donation.message}&rdquo;
                                    </p>
                                  ) : null}

                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                    <div className="flex items-center gap-2.5">
                                      <span className="font-mono text-base font-bold text-ink tabular-nums">
                                        {formatRupiah(donation.amount)}
                                      </span>
                                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                                    </div>

                                    {donation.proof_image ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="min-h-11 md:min-h-9"
                                        onClick={() =>
                                          setViewingProof({
                                            filename: donation.proof_image,
                                            amount: donation.amount,
                                            statusLabel: statusMeta.label,
                                            statusVariant: statusMeta.variant,
                                          })
                                        }
                                      >
                                        <FileImage className="h-4 w-4" aria-hidden="true" />
                                        Lihat Bukti
                                      </Button>
                                    ) : null}
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </>
                      )
                    ) : null}
                  </TabsContent>
                ))}
              </Tabs>
            </section>
          </div>
        )}
      </div>

      {viewingProof ? (
        <ProofViewer
          filename={viewingProof.filename}
          donorName={user?.name}
          amount={viewingProof.amount}
          statusLabel={viewingProof.statusLabel}
          statusVariant={viewingProof.statusVariant}
          onClose={() => setViewingProof(null)}
        />
      ) : null}
    </div>
  );
}
