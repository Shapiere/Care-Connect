import { AlertCircle, Compass } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Status kosong atau galat yang langsung mengarahkan langkah berikutnya.
 */
export function EmptyState({ icon: Icon, title, description, action, tone = 'neutral', compact = false, className }) {
  const isError = tone === 'error';
  const FallbackIcon = isError ? AlertCircle : Compass;
  const ResolvedIcon = Icon ?? FallbackIcon;

  return (
    <div
      role={isError ? 'alert' : undefined}
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border text-center',
        compact ? 'px-5 py-8' : 'px-6 py-12',
        isError ? 'border-danger/25 bg-danger-soft/60 text-ink' : 'border-border bg-surface text-ink',
        className,
      )}
    >
      <ResolvedIcon
        className={cn('mb-3 h-7 w-7', isError ? 'text-danger' : 'text-sea/80')}
        strokeWidth={1.75}
        aria-hidden="true"
      />

      <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">{title}</h3>

      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">{description}</p>}

      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{action}</div>}
    </div>
  );
}

export default EmptyState;
