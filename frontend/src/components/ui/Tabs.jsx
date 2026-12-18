import * as TabsPrimitive from '@radix-ui/react-tabs';
import { createContext, forwardRef, useContext } from 'react';
import { cn } from '../../lib/cn';

const TabsVariantContext = createContext('underline');

export function Tabs({ variant = 'underline', className, ...props }) {
  return (
    <TabsVariantContext.Provider value={variant}>
      <TabsPrimitive.Root className={cn('w-full', className)} {...props} />
    </TabsVariantContext.Provider>
  );
}

export const TabsList = forwardRef(function TabsList({ className, variant: variantProp, ...props }, ref) {
  const ctxVariant = useContext(TabsVariantContext);
  const variant = variantProp ?? ctxVariant;

  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        variant === 'pill'
          ? 'inline-flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle p-1'
          : 'flex items-center gap-1 overflow-x-auto border-b border-border',
        className,
      )}
      {...props}
    />
  );
});

export const TabsTrigger = forwardRef(function TabsTrigger({ className, variant: variantProp, ...props }, ref) {
  const ctxVariant = useContext(TabsVariantContext);
  const variant = variantProp ?? ctxVariant;

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold select-none touch-manipulation',
        'transition-[background-color,color,border-color] duration-150 ease-[var(--ease-atlas)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
        'disabled:pointer-events-none disabled:opacity-50',
        variant === 'pill'
          ? 'min-h-9 rounded-[9px] px-3.5 py-1.5 text-ink-secondary hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-sea data-[state=active]:shadow-[var(--shadow-card)]'
          : 'relative min-h-11 border-b-2 border-transparent px-4 py-2.5 text-ink-secondary hover:text-ink data-[state=active]:border-sea data-[state=active]:text-sea',
        className,
      )}
      {...props}
    />
  );
});

export const TabsContent = forwardRef(function TabsContent({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn(
        'mt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
        className,
      )}
      {...props}
    />
  );
});
