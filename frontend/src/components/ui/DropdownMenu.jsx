import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

export function DropdownMenu(props) {
  return <DropdownMenuPrimitive.Root {...props} />;
}

export const DropdownMenuTrigger = forwardRef(function DropdownMenuTrigger(props, ref) {
  return <DropdownMenuPrimitive.Trigger ref={ref} {...props} />;
});

export function DropdownMenuGroup(props) {
  return <DropdownMenuPrimitive.Group {...props} />;
}

export const DropdownMenuContent = forwardRef(function DropdownMenuContent(
  { className, sideOffset = 8, align = 'end', ...props },
  ref,
) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        className={cn(
          'z-50 min-w-[232px] overflow-hidden rounded-xl bg-surface p-1.5 text-ink shadow-[var(--shadow-elevated)] overscroll-contain',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});

export const DropdownMenuItem = forwardRef(function DropdownMenuItem({ className, inset, ...props }, ref) {
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        'relative flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink select-none',
        'transition-[background-color,color] duration-120 ease-[var(--ease-atlas)]',
        'focus:bg-surface-subtle focus:text-sea focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        inset && 'pl-8',
        className,
      )}
      {...props}
    />
  );
});

export const DropdownMenuLabel = forwardRef(function DropdownMenuLabel({ className, ...props }, ref) {
  return (
    <DropdownMenuPrimitive.Label
      ref={ref}
      className={cn('px-3 py-2 text-xs font-medium text-ink-muted', className)}
      {...props}
    />
  );
});

export const DropdownMenuSeparator = forwardRef(function DropdownMenuSeparator({ className, ...props }, ref) {
  return <DropdownMenuPrimitive.Separator ref={ref} className={cn('my-1.5 h-px bg-border', className)} {...props} />;
});
