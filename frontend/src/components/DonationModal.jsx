import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, CheckCircle2, Copy, Trash2, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatFileSize, formatNumber, formatRupiah } from '../lib/format';
import { queryKeys } from '../lib/queryKeys';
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

const NOMINAL_OPTIONS = [
  { label: 'Rp\u00A025.000', value: '25000' },
  { label: 'Rp\u00A050.000', value: '50000' },
  { label: 'Rp\u00A0100.000', value: '100000' },
  { label: 'Rp\u00A0250.000', value: '250000' },
  { label: 'Rp\u00A0500.000', value: '500000' },
  { label: 'Nominal lain', value: 'other' },
];

const DEMO_ACCOUNT = {
  bank: 'Bank Nusa Digital',
  holder: 'Yayasan CareConnect',
  numberFormatted: '8801-2026-0419',
  numberRaw: '880120260419',
};

const MAX_PROOF_BYTES = 2 * 1024 * 1024;
const SUPPORTED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const inputClass =
  'w-full min-h-11 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus:border-verified focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified disabled:bg-surface-subtle disabled:text-ink-muted';

function scrollAndFocus(ref) {
  const el = ref?.current;
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (typeof el.focus === 'function') el.focus();
}

export default function DonationModal({ open = true, onOpenChange, projectId, projectTitle, onClose, onSuccess }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);
  const alertRef = useRef(null);
  const customAmountRef = useRef(null);
  const proofTriggerRef = useRef(null);
  const guestNameRef = useRef(null);
  const guestPhoneRef = useRef(null);
  const guestEmailRef = useRef(null);

  const [selectedOption, setSelectedOption] = useState('50000');
  const [customAmount, setCustomAmount] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [pesan, setPesan] = useState('');

  const [guest, setGuest] = useState({ name: '', email: '', phone: '' });
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  const amount = selectedOption === 'other' ? customAmount : selectedOption;

  useEffect(() => {
    if (!open) return;
    setSelectedOption('50000');
    setCustomAmount('');
    setProofFile(null);
    setIsDragging(false);
    setPesan('');
    setGuest({ name: '', email: '', phone: '' });
    setIsAnonymous(false);
    setCopied(false);
    setSubmitting(false);
    setErrorMsg('');
    setFieldErrors({});
    setDone(false);
  }, [open, projectId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!proofFile) {
      setProofPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(proofFile);
    setProofPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [proofFile]);

  const handleOpenChange = (nextOpen) => {
    onOpenChange?.(nextOpen);
    if (!nextOpen) onClose?.();
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_ACCOUNT.numberRaw);
      setCopied(true);
      toast.success('Nomor rekening simulasi disalin.');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Tidak dapat menyalin otomatis. Salin nomor 8801-2026-0419 secara manual.');
    }
  };

  const applyProofFile = (file) => {
    setErrorMsg('');
    setFieldErrors((prev) => ({ ...prev, proof: '' }));
    if (!file) return;

    if (!SUPPORTED_PROOF_TYPES.includes(file.type)) {
      const msg = 'Format bukti transfer harus JPG, PNG, atau WebP.';
      setErrorMsg(msg);
      setFieldErrors((prev) => ({ ...prev, proof: msg }));
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      const msg = 'Ukuran bukti transfer maksimal 2\u00A0MB.';
      setErrorMsg(msg);
      setFieldErrors((prev) => ({ ...prev, proof: msg }));
      return;
    }

    setProofFile(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    applyProofFile(file);
    event.target.value = '';
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    applyProofFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const nextErrors = {};
    let firstInvalidRef = null;

    if (!amount || Number(amount) < 10_000) {
      nextErrors.amount = 'Jumlah donasi minimal Rp\u00A010.000.';
      firstInvalidRef ??= customAmountRef;
    }
    if (!proofFile) {
      nextErrors.proof = 'Unggah gambar bukti transfer terlebih dahulu.';
      firstInvalidRef ??= proofTriggerRef;
    }
    if (!user) {
      if (!isAnonymous && !guest.name.trim()) {
        nextErrors.guest_name = 'Isi nama lengkap atau centang opsi samarkan.';
        firstInvalidRef ??= guestNameRef;
      }
      if (!guest.phone.trim()) {
        nextErrors.guest_phone = 'Nomor WhatsApp wajib diisi untuk donasi tanpa akun.';
        firstInvalidRef ??= guestPhoneRef;
      }
      if (!guest.email.trim()) {
        nextErrors.guest_email = 'Email aktif wajib diisi untuk donasi tanpa akun.';
        firstInvalidRef ??= guestEmailRef;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg(Object.values(nextErrors)[0]);
      requestAnimationFrame(() => scrollAndFocus(firstInvalidRef?.current ? firstInvalidRef : alertRef));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('project_id', projectId);
      payload.append('amount', amount);
      if (pesan.trim()) payload.append('message', pesan.trim());
      payload.append('proof_image', proofFile);

      if (!user) {
        payload.append('guest_name', isAnonymous ? 'Hamba Allah' : guest.name.trim());
        payload.append('guest_email', guest.email.trim());
        payload.append('guest_phone', guest.phone.trim());
      }

      await api.post('/donations', payload);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projectDetail(projectId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myDonations }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminDonationsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
      ]);

      toast.success('Bukti transfer terkirim untuk verifikasi admin.');
      setDone(true);
      onSuccess?.();
    } catch (error) {
      const apiErrors = error.errors ?? {};
      setFieldErrors(apiErrors);
      setErrorMsg(error.message || 'Gagal mengirim bukti donasi. Periksa kembali isian lalu coba lagi.');
      requestAnimationFrame(() => {
        if (apiErrors.amount) scrollAndFocus(customAmountRef);
        else if (apiErrors.guest_name) scrollAndFocus(guestNameRef);
        else if (apiErrors.guest_phone) scrollAndFocus(guestPhoneRef);
        else if (apiErrors.guest_email) scrollAndFocus(guestEmailRef);
        else scrollAndFocus(alertRef);
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="lg" className="max-w-[820px]">
        <DialogHeader>
          <DialogTitle>{projectTitle}</DialogTitle>
          <DialogDescription>
            Transfer ke rekening simulasi, lalu unggah bukti agar diverifikasi admin sebelum nominal masuk ke progres.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <DialogBody className="py-10 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto flex max-w-sm flex-col items-center"
              role="status"
            >
              <CheckCircle2 className="mb-3 h-10 w-10 text-verified" strokeWidth={1.75} aria-hidden="true" />

              <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">Bukti transfer diterima</h3>

              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Donasi sebesar{' '}
                <strong className="font-semibold text-ink tabular-nums">{formatRupiah(Number(amount))}</strong> kini
                menunggu verifikasi admin.
                {user
                  ? ' Status terbaru dapat kamu pantau melalui halaman Riwayat Donasi.'
                  : ' Karena ini simulasi portofolio lokal, tidak ada pemotongan dana sungguhan.'}
              </p>

              <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
                {user && (
                  <Button asChild variant="outline" onClick={() => handleOpenChange(false)}>
                    <Link to="/riwayat-donasi">Lihat Riwayat Donasi</Link>
                  </Button>
                )}
                <Button variant="primary" onClick={() => handleOpenChange(false)}>
                  Selesai
                </Button>
              </div>
            </motion.div>
          </DialogBody>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-4">
              {errorMsg && (
                <div
                  ref={alertRef}
                  tabIndex={-1}
                  role="alert"
                  className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-12">
                <div className="min-w-0 space-y-4 md:col-span-5">
                  <div className="rounded-xl bg-sea p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                        <Building2 className="h-4 w-4 shrink-0 text-verified-light" aria-hidden="true" />
                        <span>{DEMO_ACCOUNT.bank}</span>
                      </div>
                      <span className="text-xs font-medium text-sea-soft">Simulasi demo</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-base font-semibold tracking-wide text-white tabular-nums">
                          {DEMO_ACCOUNT.numberFormatted}
                        </p>
                        <p className="text-xs text-sea-muted">a.n. {DEMO_ACCOUNT.holder}</p>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyAccount}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-sea-border bg-sea-elevated px-3 py-2 text-xs font-semibold text-white transition-[background-color,border-color] duration-150 hover:border-verified-light hover:bg-sea-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-verified-light" aria-hidden="true" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-sea-muted" aria-hidden="true" />
                            Salin
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-2.5 border-t border-sea-line pt-2 text-xs leading-relaxed text-sea-muted">
                      Rekening fiktif untuk demo lokal. Unggah gambar contoh sebagai bukti transfer.
                    </p>
                  </div>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-semibold text-ink">
                      Pilih nominal donasi <span className="text-danger">*</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {NOMINAL_OPTIONS.map((option) => {
                        const active = selectedOption === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedOption(option.value);
                              if (option.value !== 'other') setCustomAmount('');
                              setErrorMsg('');
                              setFieldErrors((prev) => ({ ...prev, amount: '' }));
                            }}
                            className={cn(
                              'min-h-11 rounded-[10px] border px-2.5 py-2 text-sm font-semibold tabular-nums',
                              'transition-[background-color,border-color,color] duration-150 ease-[var(--ease-atlas)]',
                              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verified',
                              active
                                ? 'border-sea bg-sea text-white'
                                : 'border-border-strong bg-surface text-ink hover:border-sea hover:bg-canvas',
                            )}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                    {fieldErrors.amount && selectedOption !== 'other' && (
                      <p className="text-xs font-medium text-danger">{fieldErrors.amount}</p>
                    )}
                  </fieldset>

                  {selectedOption === 'other' && (
                    <div className="space-y-1.5">
                      <label htmlFor="custom-donation-amount" className="block text-sm font-semibold text-ink">
                        Nominal lainnya <span className="text-danger">*</span>
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-ink-muted">
                          Rp
                        </span>
                        <input
                          ref={customAmountRef}
                          id="custom-donation-amount"
                          name="custom_amount"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="150.000…"
                          value={customAmount ? formatNumber(Number(customAmount)) : ''}
                          onChange={(event) => {
                            setCustomAmount(event.target.value.replace(/\D/g, ''));
                            setErrorMsg('');
                            setFieldErrors((prev) => ({ ...prev, amount: '' }));
                          }}
                          aria-invalid={Boolean(fieldErrors.amount)}
                          className={cn(inputClass, 'pl-11 tabular-nums', fieldErrors.amount && 'border-danger')}
                          required
                        />
                      </div>
                      {fieldErrors.amount ? (
                        <p className="text-xs font-medium text-danger">{fieldErrors.amount}</p>
                      ) : (
                        <p className="text-xs text-ink-muted">Minimal Rp&nbsp;10.000.</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-4 md:col-span-7 md:border-l md:border-border md:pl-6">
                  <div className="space-y-1.5">
                    <label htmlFor="donation-proof" className="block text-sm font-semibold text-ink">
                      Bukti transfer <span className="text-danger">*</span>
                    </label>

                    <input
                      ref={fileInputRef}
                      id="donation-proof"
                      name="proof_image"
                      type="file"
                      accept={SUPPORTED_PROOF_TYPES.join(',')}
                      onChange={handleFileChange}
                      className="sr-only"
                      aria-describedby="donation-proof-help"
                    />

                    {proofFile && proofPreviewUrl ? (
                      <div className="flex items-center gap-3.5 rounded-xl border border-verified/30 bg-verified-soft/45 p-3">
                        <img
                          src={proofPreviewUrl}
                          alt={`Pratinjau bukti transfer ${proofFile.name}`}
                          width={72}
                          height={72}
                          className="h-[72px] w-[72px] shrink-0 rounded-lg border border-border bg-surface object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{proofFile.name}</p>
                          <p id="donation-proof-help" className="mt-0.5 text-xs text-verified-ink tabular-nums">
                            {formatFileSize(proofFile.size)} siap diunggah
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button
                              ref={proofTriggerRef}
                              size="sm"
                              variant="outline"
                              onClick={() => fileInputRef.current?.click()}
                              className="min-h-11 px-3 text-xs sm:min-h-9"
                            >
                              Ganti
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setProofFile(null)}
                              className="min-h-11 px-2.5 text-xs text-danger hover:bg-danger-soft hover:text-danger sm:min-h-9"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Hapus
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(event) => {
                          event.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={cn(
                          'flex flex-col gap-3 rounded-xl border border-dashed px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
                          'transition-[background-color,border-color] duration-150',
                          fieldErrors.proof
                            ? 'border-danger bg-danger-soft/40'
                            : isDragging
                              ? 'border-verified bg-verified-soft/60'
                              : 'border-border-strong bg-canvas/60 hover:border-sea',
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <Upload className="mt-0.5 h-4 w-4 shrink-0 text-sea" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">Tarik gambar atau pilih berkas</p>
                            <p id="donation-proof-help" className="text-xs text-ink-muted">
                              JPG, PNG, atau WebP (maksimal 2&nbsp;MB)
                            </p>
                          </div>
                        </div>

                        <Button
                          ref={proofTriggerRef}
                          size="md"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          className="shrink-0"
                        >
                          Pilih bukti
                        </Button>
                      </div>
                    )}

                    {fieldErrors.proof && <p className="text-xs font-medium text-danger">{fieldErrors.proof}</p>}
                  </div>

                  {!user && (
                    <div className="space-y-3 border-t border-border pt-4">
                      <div>
                        <h3 className="font-display text-sm font-bold text-ink">Identitas donatur tanpa akun</h3>
                        <p className="text-xs text-ink-muted">
                          Kontak hanya dipakai untuk konfirmasi verifikasi dan tidak ditampilkan publik.
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label htmlFor="guest-name" className="block text-sm font-semibold text-ink">
                            Nama <span className="text-danger">*</span>
                          </label>
                          <input
                            ref={guestNameRef}
                            id="guest-name"
                            name="guest_name"
                            type="text"
                            autoComplete="name"
                            placeholder="Nama lengkap…"
                            value={guest.name}
                            onChange={(event) => {
                              setGuest((prev) => ({ ...prev, name: event.target.value }));
                              setFieldErrors((prev) => ({ ...prev, guest_name: '' }));
                            }}
                            disabled={isAnonymous}
                            aria-invalid={Boolean(fieldErrors.guest_name)}
                            required={!isAnonymous}
                            className={cn(inputClass, fieldErrors.guest_name && 'border-danger')}
                          />
                          {fieldErrors.guest_name && (
                            <p className="text-xs font-medium text-danger">{fieldErrors.guest_name}</p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="guest-phone" className="block text-sm font-semibold text-ink">
                            WhatsApp <span className="text-danger">*</span>
                          </label>
                          <input
                            ref={guestPhoneRef}
                            id="guest-phone"
                            name="guest_phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="081234567890…"
                            value={guest.phone}
                            onChange={(event) => {
                              setGuest((prev) => ({ ...prev, phone: event.target.value }));
                              setFieldErrors((prev) => ({ ...prev, guest_phone: '' }));
                            }}
                            aria-invalid={Boolean(fieldErrors.guest_phone)}
                            required
                            className={cn(inputClass, 'tabular-nums', fieldErrors.guest_phone && 'border-danger')}
                          />
                          {fieldErrors.guest_phone && (
                            <p className="text-xs font-medium text-danger">{fieldErrors.guest_phone}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="guest-email" className="block text-sm font-semibold text-ink">
                          Email aktif <span className="text-danger">*</span>
                        </label>
                        <input
                          ref={guestEmailRef}
                          id="guest-email"
                          name="guest_email"
                          type="email"
                          autoComplete="email"
                          spellCheck={false}
                          placeholder="nama@contoh.id…"
                          value={guest.email}
                          onChange={(event) => {
                            setGuest((prev) => ({ ...prev, email: event.target.value }));
                            setFieldErrors((prev) => ({ ...prev, guest_email: '' }));
                          }}
                          aria-invalid={Boolean(fieldErrors.guest_email)}
                          required
                          className={cn(inputClass, fieldErrors.guest_email && 'border-danger')}
                        />
                        {fieldErrors.guest_email && (
                          <p className="text-xs font-medium text-danger">{fieldErrors.guest_email}</p>
                        )}
                      </div>

                      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink select-none sm:min-h-8">
                        <input
                          type="checkbox"
                          checked={isAnonymous}
                          onChange={(event) => {
                            setIsAnonymous(event.target.checked);
                            if (event.target.checked) setFieldErrors((prev) => ({ ...prev, guest_name: '' }));
                          }}
                          className="h-4 w-4 rounded border-border-strong accent-verified"
                        />
                        <span>Samarkan nama publik sebagai Hamba Allah</span>
                      </label>
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-border pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="donation-message" className="text-sm font-semibold text-ink">
                        Pesan untuk pengelola
                      </label>
                      <span className="text-xs text-ink-muted tabular-nums">Opsional ({pesan.length}/500)</span>
                    </div>
                    <textarea
                      id="donation-message"
                      name="message"
                      rows={2}
                      maxLength={500}
                      placeholder="Tulis doa atau dukungan singkat…"
                      value={pesan}
                      onChange={(event) => setPesan(event.target.value)}
                      className={cn(inputClass, 'min-h-[68px] resize-y')}
                    />
                  </div>
                </div>
              </div>
            </DialogBody>

            <DialogFooter className="bg-surface">
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
                Batal
              </Button>
              <Button type="submit" variant="beaconBright" disabled={submitting} className="focus-visible:outline-sea">
                {submitting ? 'Mengirim bukti…' : 'Kirim untuk Diverifikasi'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
