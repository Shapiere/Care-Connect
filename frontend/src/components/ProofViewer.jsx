import { ExternalLink, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchProofObjectUrl } from '../lib/api';
import { cn } from '../lib/cn';
import { formatRupiah } from '../lib/format';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/Dialog';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, SkeletonGroup } from './ui/Skeleton';

/**
 * Penampil bukti transfer terproteksi (diakses lewat Bearer token dan blob URL).
 * Dapat dipakai ulang oleh Panel Admin maupun halaman Riwayat Donasi milik donatur.
 */
export default function ProofViewer({
  filename,
  donorName,
  amount,
  statusLabel,
  statusVariant = 'neutral',
  open = true,
  onOpenChange,
  onClose,
}) {
  const [objectUrl, setObjectUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoomed, setZoomed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const handleOpenChange = (nextOpen) => {
    onOpenChange?.(nextOpen);
    if (!nextOpen) onClose?.();
  };

  const handleRetry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!filename || !open) return undefined;

    let revoked = false;
    let createdUrl = '';

    setLoading(true);
    setError('');
    setObjectUrl('');
    setZoomed(false);

    fetchProofObjectUrl(filename)
      .then((url) => {
        if (revoked) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
      })
      .catch((err) => {
        if (!revoked) {
          setError(err.message || 'Bukti transfer tidak dapat dimuat.');
        }
      })
      .finally(() => {
        if (!revoked) setLoading(false);
      });

    return () => {
      revoked = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [filename, open, attempt]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle>Bukti Transfer</DialogTitle>
            {statusLabel && <Badge variant={statusVariant}>{statusLabel}</Badge>}
          </div>
          <DialogDescription>
            {donorName ? `Donatur: ${donorName}` : 'Lampiran bukti transfer donasi'}
            {amount ? `, nominal ${formatRupiah(amount)}` : ''}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="p-0">
          {loading ? (
            <div className="bg-surface-subtle/60 p-6">
              <SkeletonGroup label="Memuat bukti transfer…">
                <Skeleton className="aspect-[4/3] w-full rounded-xl bg-surface" />
              </SkeletonGroup>
            </div>
          ) : error ? (
            <div className="p-6">
              <EmptyState
                tone="error"
                compact
                className="border-0"
                title="Bukti transfer tidak dapat dibuka"
                description={error}
                action={
                  <Button size="sm" variant="outline" onClick={handleRetry}>
                    Coba lagi
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="max-h-[62dvh] overflow-auto bg-surface-subtle/60 p-4 overscroll-contain">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Kembalikan bukti transfer ke ukuran normal' : 'Perbesar bukti transfer'}
                className={cn(
                  'mx-auto block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                  zoomed ? 'w-[150%] cursor-zoom-out' : 'max-w-full cursor-zoom-in',
                )}
              >
                <img
                  src={objectUrl}
                  alt={`Bukti transfer dari ${donorName || 'donatur'}`}
                  width={900}
                  height={675}
                  className={cn(
                    'mx-auto rounded-lg bg-surface',
                    zoomed ? 'w-full max-w-none' : 'max-h-[56dvh] w-auto max-w-full object-contain',
                  )}
                />
              </button>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="justify-between bg-surface">
          <div className="flex flex-wrap items-center gap-2">
            {objectUrl && !error && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setZoomed((z) => !z)}
                  className="min-h-11 sm:min-h-9"
                >
                  {zoomed ? (
                    <>
                      <ZoomOut className="h-4 w-4" aria-hidden="true" />
                      Ukuran normal
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-4 w-4" aria-hidden="true" />
                      Perbesar
                    </>
                  )}
                </Button>
                <Button asChild size="sm" variant="ghost" className="min-h-11 sm:min-h-9">
                  <a href={objectUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    Buka di tab baru
                  </a>
                </Button>
              </>
            )}
          </div>

          <Button variant="primary" size="sm" onClick={() => handleOpenChange(false)} className="min-h-11 sm:min-h-9">
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
