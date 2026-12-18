import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  HeartPulse,
  Home,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trees,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { projectImageUrl } from '../lib/api';
import { categoryLabel, categoryStyle } from '../lib/categories';
import { cn } from '../lib/cn';
import { daysUntil, formatRupiahShort, progressPercent, remainingAmount } from '../lib/format';
import { getProjectRegion } from '../lib/regions';
import DonationModal from './DonationModal';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

const CATEGORY_ICONS = {
  PENDIDIKAN: GraduationCap,
  KESEHATAN: HeartPulse,
  LINGKUNGAN: Trees,
  BENCANA_ALAM: TriangleAlert,
  SOSIAL: Users,
  PANTI_ASUHAN: Home,
  INFRASTRUKTUR: Building2,
  LAINNYA: Sparkles,
};

/**
 * Pengganti area visual saat kampanye belum memiliki foto sampul.
 * Tetap diekspor untuk digunakan ulang pada ProjectDetail dan panel tinjauan.
 */
export function CategoryImageFallback({ category, label, className }) {
  const { background, color } = categoryStyle(category);
  const Icon = CATEGORY_ICONS[category] ?? CATEGORY_ICONS.LAINNYA;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };

  return (
    <div
      className={cn('flex h-full w-full items-center justify-center', className)}
      style={{ backgroundColor: background, color }}
      {...a11y}
    >
      <Icon className="h-12 w-12 opacity-85" aria-hidden="true" />
    </div>
  );
}

/**
 * Kartu kampanye CareConnect.
 * Mendukung `variant="default"` (kartu grid standar dengan footer tenang)
 * dan `variant="spotlight"` (kartu sorotan lebar 2 kolom di Beranda).
 */
function ProjectCard({ project, variant = 'default', priority = false }) {
  const [showModal, setShowModal] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const { id, title, description, category, deadline } = project;
  const collected = Number(project.current_donation ?? 0);
  const target = Number(project.target_donation ?? 0);
  const percent = progressPercent(collected, target);
  const isCompleted = percent >= 100;
  const daysLeft = daysUntil(deadline);
  const isExpired = daysLeft !== null && daysLeft < 0;
  const canDonate = !isCompleted && !isExpired;
  const imageUrl = imageFailed ? null : projectImageUrl(project.image_url);
  const region = getProjectRegion(project);
  const isSpotlight = variant === 'spotlight';

  const deadlineLabel =
    daysLeft === null
      ? 'Tanpa tenggat'
      : daysLeft > 0
        ? `${daysLeft} hari lagi`
        : daysLeft === 0
          ? 'Hari terakhir'
          : 'Tenggat berakhir';

  const remaining = remainingAmount(collected, target);
  const isUrgent = !isCompleted && !isExpired && daysLeft !== null && daysLeft <= 30;
  const progressMetaLabel = isCompleted
    ? 'Dana terpenuhi'
    : isExpired
      ? 'Donasi ditutup'
      : isUrgent
        ? `Kurang ${formatRupiahShort(remaining)}`
        : deadlineLabel;

  return (
    <>
      <article
        className={cn(
          'group overflow-hidden rounded-2xl border border-border bg-surface',
          'transition-[border-color] duration-200 ease-[var(--ease-atlas)] hover:border-border-strong',
          isSpotlight ? 'grid md:grid-cols-12' : 'flex h-full flex-col',
        )}
      >
        <Link
          to={`/projects/${id}`}
          className={cn(
            'relative block overflow-hidden bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified',
            isSpotlight ? 'aspect-[16/10] md:col-span-7 md:aspect-auto md:min-h-[340px]' : 'aspect-[16/10] w-full',
          )}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              width={900}
              height={562}
              loading={priority ? 'eager' : 'lazy'}
              {...(priority ? { fetchpriority: 'high' } : {})}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-[transform] duration-300 ease-[var(--ease-atlas)] group-hover:scale-[1.02]"
            />
          ) : (
            <CategoryImageFallback category={category} label={title} />
          )}

          {(isCompleted || isExpired || isUrgent) && (
            <div className="pointer-events-none absolute top-3 right-3">
              {isCompleted ? (
                <Badge variant="verified" className="border-transparent bg-verified text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Tercapai
                </Badge>
              ) : isExpired ? (
                <Badge variant="sea">Berakhir</Badge>
              ) : (
                <Badge variant="urgent">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {daysLeft === 0 ? 'Hari terakhir' : `${daysLeft} hari lagi`}
                </Badge>
              )}
            </div>
          )}
        </Link>

        <div className={cn('flex flex-1 flex-col p-5', isSpotlight && 'md:col-span-5 md:p-6')}>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-sea">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
              <span>{region.shortLabel}</span>
            </span>
            <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
            <span className="font-medium text-ink-muted">{categoryLabel(category)}</span>
          </div>

          <h3
            className={cn(
              'font-display font-bold leading-snug tracking-[-0.02em] text-ink',
              isSpotlight ? 'text-xl md:text-2xl' : 'text-lg',
            )}
          >
            <Link
              to={`/projects/${id}`}
              className="line-clamp-2 transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              {title}
            </Link>
          </h3>

          <p
            className={cn(
              'mt-2 text-sm leading-relaxed text-ink-secondary',
              isSpotlight ? 'line-clamp-3' : 'line-clamp-2',
            )}
          >
            {description}
          </p>

          <div className="mt-auto space-y-2.5 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
              <span className="font-display text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
                {formatRupiahShort(collected)}
              </span>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                dari target {formatRupiahShort(target)}
              </span>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progres donasi ${title}`}
            >
              <div
                className="h-full w-full origin-left rounded-full bg-verified transition-[transform] duration-300 ease-[var(--ease-atlas)]"
                style={{ transform: `scaleX(${percent / 100})` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-verified-ink tabular-nums">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {percent}% terverifikasi
              </span>
              <span className="font-medium text-ink-muted tabular-nums">{progressMetaLabel}</span>
            </div>

            {isSpotlight ? (
              <div className="flex flex-wrap gap-2.5 pt-2.5">
                <Button
                  variant={canDonate ? 'beaconBright' : 'outline'}
                  size="md"
                  disabled={!canDonate}
                  onClick={() => setShowModal(true)}
                  className={cn('min-w-[160px] flex-1', canDonate && 'focus-visible:outline-sea')}
                >
                  {isCompleted ? 'Target Tercapai' : isExpired ? 'Batas Waktu Berakhir' : 'Donasi Sekarang'}
                </Button>

                <Button asChild variant="outline" size="md">
                  <Link to={`/projects/${id}`}>Lihat Detail</Link>
                </Button>
              </div>
            ) : (
              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border pt-3.5">
                {canDonate ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowModal(true)}
                    className="min-h-11 px-4 hover:border-sea hover:bg-sea hover:text-white sm:min-h-9"
                  >
                    Donasi
                  </Button>
                ) : (
                  <span className="text-xs font-semibold text-ink-muted">
                    {isCompleted ? 'Target tercapai' : 'Batas waktu berakhir'}
                  </span>
                )}

                <Link
                  to={`/projects/${id}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-sea transition-[color] duration-150 hover:text-verified-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified sm:min-h-9"
                >
                  <span>Detail</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </article>

      {showModal && (
        <DonationModal
          open={showModal}
          onOpenChange={setShowModal}
          projectId={id}
          projectTitle={title}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}

export default ProjectCard;
