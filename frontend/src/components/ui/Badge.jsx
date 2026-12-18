import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap',
  {
    variants: {
      variant: {
        verified: 'bg-verified-soft text-verified-ink border border-verified/20',
        pending: 'bg-warning-soft text-warning-ink border border-warning/20',
        rejected: 'bg-danger-soft text-danger border border-danger/20',
        urgent: 'bg-beacon text-white',
        neutral: 'bg-surface-subtle text-ink-secondary border border-border',
        sea: 'bg-sea text-white',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export function Badge({ className, variant, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}

export default Badge;
