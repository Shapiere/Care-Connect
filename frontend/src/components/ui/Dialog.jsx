import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Dialog(props) {
  return <DialogPrimitive.Root {...props} />;
}

export const DialogTrigger = forwardRef(function DialogTrigger(props, ref) {
  return <DialogPrimitive.Trigger ref={ref} {...props} />;
});

export function DialogPortal(props) {
  return <DialogPrimitive.Portal {...props} />;
}

export const DialogClose = forwardRef(function DialogClose(props, ref) {
  return <DialogPrimitive.Close ref={ref} {...props} />;
});

export const DialogOverlay = forwardRef(function DialogOverlay({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Overlay ref={ref} asChild {...props}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={cn('fixed inset-0 z-50 bg-sea/60 backdrop-blur-[2px]', className)}
      />
    </DialogPrimitive.Overlay>
  );
});

export const DialogContent = forwardRef(function DialogContent(
  { className, children, size = 'md', hideCloseButton = false, ...props },
  ref,
) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <DialogPrimitive.Content ref={ref} asChild {...props}>
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'pointer-events-auto relative flex max-h-[min(90dvh,800px)] w-full flex-col overflow-hidden rounded-2xl bg-surface text-ink shadow-[var(--shadow-modal)] overscroll-contain',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
              SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
              className,
            )}
          >
            {children}
            {!hideCloseButton && (
              <DialogPrimitive.Close
                aria-label="Tutup dialog"
                className="absolute top-3.5 right-3.5 inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-secondary transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            )}
          </motion.div>
        </DialogPrimitive.Content>
      </div>
    </DialogPortal>
  );
});

export function DialogHeader({ className, ...props }) {
  return (
    <div className={cn('flex flex-col gap-1 border-b border-border px-6 pt-6 pb-4 pr-14', className)} {...props} />
  );
}

export const DialogTitle = forwardRef(function DialogTitle({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn('font-display text-xl font-bold leading-snug tracking-[-0.02em] text-ink', className)}
      {...props}
    />
  );
});

export const DialogDescription = forwardRef(function DialogDescription({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn('text-sm leading-relaxed text-ink-secondary', className)}
      {...props}
    />
  );
});

export function DialogBody({ className, ...props }) {
  return <div className={cn('flex-1 overflow-y-auto overscroll-contain px-6 py-5', className)} {...props} />;
}

export function DialogFooter({ className, ...props }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-canvas/60 px-6 py-4',
        className,
      )}
      {...props}
    />
  );
}
