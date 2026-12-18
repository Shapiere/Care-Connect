import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans font-semibold',
    'select-none touch-manipulation',
    'transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[var(--ease-atlas)]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: 'bg-sea text-white hover:bg-sea-elevated active:translate-y-px',
        beacon: 'bg-beacon text-white hover:bg-beacon-hover active:translate-y-px',
        beaconBright:
          'bg-beacon-bright text-sea hover:bg-beacon-bright-hover active:translate-y-px focus-visible:outline-beacon-bright',
        verified: 'bg-verified text-white hover:bg-verified-hover active:translate-y-px focus-visible:outline-sea',
        outline: 'border border-border-strong bg-surface text-ink hover:bg-surface-subtle hover:border-sea/60',
        outlineLight:
          'border border-sea-border bg-transparent text-white hover:bg-sea-elevated focus-visible:outline-beacon-bright',
        ghost: 'bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink',
        danger: 'bg-danger text-white hover:bg-danger-hover active:translate-y-px',
      },
      size: {
        sm: 'min-h-9 rounded-[9px] px-3.5 text-sm',
        md: 'min-h-11 rounded-[10px] px-5 text-sm',
        lg: 'min-h-12 rounded-[11px] px-6 text-base',
        icon: 'h-11 w-11 rounded-[10px] p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export const Button = forwardRef(function Button(
  { className, variant, size, asChild = false, type = 'button', ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      {...(!asChild ? { type } : {})}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export default Button;
