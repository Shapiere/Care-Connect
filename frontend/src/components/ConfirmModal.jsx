import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/cn';
import { Button } from './ui/Button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle } from './ui/Dialog';

/** Menyorot judul kegiatan yang diapit tanda kutip agar target aksi langsung terbaca jelas. */
function renderMessageWithEmphasis(message) {
  if (typeof message !== 'string') return message;
  const parts = message.split(/([“"][^”"]+[”"])/g);
  if (parts.length === 1) return message;

  return parts.map((part, index) =>
    /^[“"].+[”"]$/.test(part) ? (
      <strong key={index} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Hapus',
  loadingLabel = 'Menghapus…',
  cancelLabel = 'Batal',
  tone = 'danger',
  onConfirm,
  onCancel,
  isLoading = false,
}) {
  const isDanger = tone === 'danger';
  const Icon = isDanger ? AlertTriangle : ShieldCheck;

  return (
    <Dialog
      open={Boolean(isOpen)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isLoading) onCancel?.();
      }}
    >
      <DialogContent size="sm" role="alertdialog" hideCloseButton={isLoading}>
        <DialogBody className="space-y-2.5 pt-6 pr-12 pb-5">
          <div className="flex items-center gap-2.5">
            <Icon
              className={cn('h-[18px] w-[18px] shrink-0', isDanger ? 'text-danger' : 'text-verified')}
              strokeWidth={2}
              aria-hidden="true"
            />
            <DialogTitle className="text-lg">{title}</DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed text-ink-secondary">
            {renderMessageWithEmphasis(message)}
          </DialogDescription>
        </DialogBody>

        <DialogFooter className="bg-surface">
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button variant={isDanger ? 'danger' : tone} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? loadingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
