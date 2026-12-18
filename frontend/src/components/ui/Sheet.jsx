import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

const SIZE_CLASSES = {
  sm: 'max-w-xs sm:max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
};

export function Sheet(props) {
  return <DialogPrimitive.Root {...props} />;
}

export const SheetTrigger = forwardRef(function SheetTrigger(props, ref) {
  return <DialogPrimitive.Trigger ref={ref} {...props} />;
});

export const SheetClose = forwardRef(function SheetClose(props, ref) {
  return <DialogPrimitive.Close ref={ref} {...props} />;
});

export const SheetContent = forwardRef(function SheetContent(
  { className, children, side = 'right', size = 'md', hideCloseButton = false, ...props },
  ref,
) {
  const fromX = side === 'left' ? '-100%' : '100%';
  const sidePosition = side === 'left' ? 'left-0' : 'right-0';

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay asChild>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 bg-sea/60 backdrop-blur-[2px]"
        />
      </DialogPrimitive.Overlay>

      <DialogPrimitive.Content ref={ref} asChild {...props}>
        <motion.div
          initial={{ x: fromX }}
          animate={{ x: 0 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            'fixed inset-y-0 z-50 flex h-dvh w-full flex-col bg-surface text-ink shadow-[var(--shadow-modal)] overscroll-contain',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
            sidePosition,
            SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
            className,
          )}
        >
          {children}
          {!hideCloseButton && (
            <DialogPrimitive.Close
              aria-label="Tutup panel"
              className="absolute top-3.5 right-3.5 inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-secondary transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          )}
        </motion.div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});

export function SheetHeader({ className, ...props }) {
  return (
    <div className={cn('flex flex-col gap-1 border-b border-border px-6 pt-5 pb-4 pr-14', className)} {...props} />
  );
}

export const SheetTitle = forwardRef(function SheetTitle({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn('font-display text-lg font-bold leading-snug tracking-[-0.02em] text-ink', className)}
      {...props}
    />
  );
});

export const SheetDescription = forwardRef(function SheetDescription({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn('text-sm leading-relaxed text-ink-secondary', className)}
      {...props}
    />
  );
});

export function SheetBody({ className, ...props }) {
  return <div className={cn('flex-1 overflow-y-auto overscroll-contain px-6 py-5', className)} {...props} />;
}

export function SheetFooter({ className, ...props }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-canvas/70 px-6 py-4',
        className,
      )}
      {...props}
    />
  );
}
