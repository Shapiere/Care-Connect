import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, FolderHeart, HandCoins, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDateTime } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { SkeletonGroup, SkeletonListItem } from './ui/Skeleton';

const UNREAD_POLL_MS = 60_000;

const NOTIFICATION_META = {
  donation: {
    icon: HandCoins,
    route: '/riwayat-donasi',
    iconClass: 'text-verified',
  },
  volunteer: {
    icon: Users,
    route: '/relawan',
    iconClass: 'text-sea',
  },
  project: {
    icon: FolderHeart,
    route: '/galang-dana-saya',
    iconClass: 'text-beacon',
  },
  info: {
    icon: Bell,
    route: '/projects',
    iconClass: 'text-ink-muted',
  },
};

export default function NotificationDropdown({ className, tone = 'light' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const unreadQuery = useQuery({
    queryKey: queryKeys.unreadCount,
    queryFn: async () => {
      const { data } = await api.get('/notifications/unread-count');
      return data?.unread_count ?? 0;
    },
    enabled: Boolean(user),
    refetchInterval: UNREAD_POLL_MS,
  });

  const listQuery = useQuery({
    queryKey: queryKeys.notifications,
    queryFn: async () => {
      const { data } = await api.get('/notifications');
      const count = data?.unread_count ?? 0;
      queryClient.setQueryData(queryKeys.unreadCount, count);
      return data?.notifications ?? [];
    },
    enabled: Boolean(user) && open,
    staleTime: 10_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications });
      const prevList = queryClient.getQueryData(queryKeys.notifications);
      const prevCount = queryClient.getQueryData(queryKeys.unreadCount);

      queryClient.setQueryData(queryKeys.notifications, (items = []) =>
        items.map((item) => (item.id === id ? { ...item, is_read: true } : item)),
      );
      queryClient.setQueryData(queryKeys.unreadCount, (count = 0) => Math.max(0, count - 1));

      return { prevList, prevCount };
    },
    onSuccess: (response) => {
      if (typeof response?.data?.unread_count === 'number') {
        queryClient.setQueryData(queryKeys.unreadCount, response.data.unread_count);
      }
    },
    onError: (_err, _id, context) => {
      if (context?.prevList) queryClient.setQueryData(queryKeys.notifications, context.prevList);
      if (typeof context?.prevCount === 'number') {
        queryClient.setQueryData(queryKeys.unreadCount, context.prevCount);
      }
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications });
      const prevList = queryClient.getQueryData(queryKeys.notifications);
      const prevCount = queryClient.getQueryData(queryKeys.unreadCount);

      queryClient.setQueryData(queryKeys.notifications, (items = []) =>
        items.map((item) => ({ ...item, is_read: true })),
      );
      queryClient.setQueryData(queryKeys.unreadCount, 0);

      return { prevList, prevCount };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevList) queryClient.setQueryData(queryKeys.notifications, context.prevList);
      if (typeof context?.prevCount === 'number') {
        queryClient.setQueryData(queryKeys.unreadCount, context.prevCount);
      }
    },
  });

  if (!user) return null;

  const isDark = tone === 'dark';
  const unreadCount = unreadQuery.data ?? 0;
  const notifications = listQuery.data ?? [];
  const hasUnread = notifications.some((item) => !item.is_read) || unreadCount > 0;

  const handleSelectItem = (notification) => {
    if (!notification.is_read) {
      markReadMutation.mutate(notification.id);
    }
    const meta = NOTIFICATION_META[notification.type] ?? NOTIFICATION_META.info;
    setOpen(false);
    navigate(meta.route);
  };

  return (
    <DropdownMenuPrimitive.Root open={open} onOpenChange={setOpen}>
      <DropdownMenuPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn(
            'relative inline-flex h-11 w-11 items-center justify-center rounded-[10px]',
            'transition-[background-color,color] duration-150 ease-[var(--ease-atlas)]',
            isDark
              ? 'text-sea-muted hover:bg-sea-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright'
              : 'text-ink-secondary hover:bg-surface-subtle hover:text-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
            open && (isDark ? 'bg-sea-elevated text-white' : 'bg-surface-subtle text-sea'),
            className,
          )}
          aria-label={unreadCount > 0 ? `Notifikasi (${unreadCount} belum dibaca)` : 'Notifikasi'}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className={cn(
                'absolute -top-0.5 -right-0.5 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold leading-none tabular-nums',
                isDark ? 'bg-beacon-bright text-sea' : 'bg-beacon text-white',
              )}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuPrimitive.Trigger>

      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-2xl bg-surface text-ink shadow-[var(--shadow-elevated)] overscroll-contain"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-ink">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-beacon-soft px-2 py-0.5 text-xs font-semibold text-beacon-ink tabular-nums">
                  {unreadCount} baru
                </span>
              )}
            </div>

            {hasUnread && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-verified-ink transition-[background-color,color] duration-150 hover:bg-verified-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified disabled:opacity-50 sm:min-h-8"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai dibaca
              </button>
            )}
          </div>

          <div className="max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain" aria-live="polite">
            {listQuery.isPending ? (
              <SkeletonGroup label="Memuat notifikasi…" className="space-y-2 p-3">
                <SkeletonListItem avatarSize={32} lines={2} trailing={false} />
                <SkeletonListItem avatarSize={32} lines={2} trailing={false} />
                <SkeletonListItem avatarSize={32} lines={2} trailing={false} />
              </SkeletonGroup>
            ) : listQuery.isError ? (
              <div className="p-3">
                <EmptyState
                  tone="error"
                  compact
                  className="border-0"
                  title="Gagal memuat notifikasi"
                  description={listQuery.error?.message || 'Periksa koneksi lalu coba muat ulang.'}
                  action={
                    <Button size="sm" variant="outline" onClick={() => listQuery.refetch()}>
                      Coba lagi
                    </Button>
                  }
                />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-3">
                <EmptyState
                  compact
                  icon={Bell}
                  className="border-0 bg-transparent"
                  title="Belum ada notifikasi"
                  description="Pembaruan verifikasi donasi, relawan, dan galang dana akan tampil di sini."
                />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notification) => {
                  const meta = NOTIFICATION_META[notification.type] ?? NOTIFICATION_META.info;
                  const TypeIcon = meta.icon;
                  const unread = !notification.is_read;

                  return (
                    <DropdownMenuPrimitive.Item
                      key={notification.id}
                      onSelect={() => handleSelectItem(notification)}
                      className={cn(
                        'flex w-full cursor-pointer items-start gap-2.5 px-4 py-3 text-left',
                        'transition-[background-color] duration-120 ease-[var(--ease-atlas)]',
                        'hover:bg-canvas focus:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-verified',
                      )}
                    >
                      <span className="mt-1.5 flex w-2 shrink-0 items-center justify-center">
                        {unread ? (
                          <>
                            <span className="h-1.5 w-1.5 rounded-full bg-verified" aria-hidden="true" />
                            <span className="sr-only">Belum dibaca</span>
                          </>
                        ) : null}
                      </span>

                      <TypeIcon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.iconClass)} aria-hidden="true" />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              'text-sm leading-snug',
                              unread ? 'font-semibold text-ink' : 'font-medium text-ink-secondary',
                            )}
                          >
                            {notification.title}
                          </span>
                          <time className="shrink-0 text-xs text-ink-muted tabular-nums">
                            {formatDateTime(notification.created_at)}
                          </time>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                          {notification.message}
                        </p>
                      </div>
                    </DropdownMenuPrimitive.Item>
                  );
                })}
              </div>
            )}
          </div>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
