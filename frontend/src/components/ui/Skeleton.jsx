import { cn } from '../../lib/cn';

const TEXT_LINE_WIDTHS = ['100%', '90%', '76%', '64%', '84%'];

export function Skeleton({ width, height, radius, className, style, ...props }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse rounded-lg bg-surface-subtle', className)}
      style={{
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
        ...(radius !== undefined ? { borderRadius: radius } : {}),
        ...style,
      }}
      {...props}
    />
  );
}

export function SkeletonGroup({ label = 'Memuat data…', className, children }) {
  return (
    <div className={className} role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function SkeletonText({ lines = 3, height = 14, gap = 10, className }) {
  return (
    <div className={cn('flex flex-col', className)} style={{ gap }}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={TEXT_LINE_WIDTHS[index % TEXT_LINE_WIDTHS.length]} height={height} />
      ))}
    </div>
  );
}

export function SkeletonProjectCard({ variant = 'default' }) {
  const isSpotlight = variant === 'spotlight';

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-surface',
        isSpotlight ? 'grid md:grid-cols-12' : 'flex flex-col',
      )}
    >
      <Skeleton
        className={cn('aspect-[16/10] w-full rounded-none', isSpotlight && 'md:col-span-7 md:aspect-auto md:h-full')}
      />

      <div className={cn('flex flex-1 flex-col gap-3 p-5', isSpotlight && 'md:col-span-5 md:p-6')}>
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>

        <Skeleton className="h-6 w-4/5" />
        <SkeletonText lines={2} height={14} gap={8} />

        <div className="mt-auto space-y-2.5 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="mt-2 h-11 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonListItem({ avatarSize = 44, lines = 2, trailing = true }) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-border bg-surface p-4">
      <Skeleton width={avatarSize} height={avatarSize} radius="9999px" className="shrink-0" />
      <div className="min-w-0 flex-1 space-y-2">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} width={index === 0 ? '58%' : '36%'} height={index === 0 ? 16 : 12} />
        ))}
      </div>
      {trailing && (
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      )}
    </div>
  );
}

export function SkeletonTableRow({ widths = ['28%', '22%', '18%', '14%'], height = 14, className }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-4 last:border-b-0',
        className,
      )}
    >
      {widths.map((width, index) => (
        <Skeleton key={index} width={width} height={height} />
      ))}
    </div>
  );
}
