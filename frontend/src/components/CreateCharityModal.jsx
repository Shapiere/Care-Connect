import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api, projectImageUrl } from '../lib/api';
import { CATEGORIES, categoryLabel } from '../lib/categories';
import { cn } from '../lib/cn';
import { formatFileSize, formatNumber } from '../lib/format';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/DropdownMenu';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Tanggal hari ini berbasis kalender lokal pengguna (YYYY-MM-DD), bukan UTC. */
function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildInitialForm(editData) {
  return {
    title: editData?.title ?? '',
    description: editData?.description ?? '',
    target_donation: editData?.target_donation ? formatNumber(editData.target_donation) : '',
    deadline: editData?.deadline ? new Date(editData.deadline).toISOString().slice(0, 10) : '',
    category: editData?.category ?? 'LAINNYA',
  };
}

function scrollAndFocus(ref) {
  const el = ref?.current;
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (typeof el.focus === 'function') el.focus();
}

const inputClass =
  'w-full min-h-11 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted transition-[border-color] duration-150 focus:border-verified focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-verified';

export default function CreateCharityModal({ open = true, onOpenChange, onClose, onSuccess, editData }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const alertRef = useRef(null);
  const titleRef = useRef(null);
  const targetRef = useRef(null);
  const deadlineRef = useRef(null);
  const descriptionRef = useRef(null);
  const isEdit = Boolean(editData);

  const [form, setForm] = useState(() => buildInitialForm(editData));
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm(buildInitialForm(editData));
    setImageFile(null);
    setLoading(false);
    setError('');
    setFieldErrors({});
  }, [open, editData]);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [imageFile]);

  const existingImageUrl = isEdit ? projectImageUrl(editData?.image_url) : null;
  const activeCoverUrl = previewUrl || existingImageUrl;

  const handleOpenChange = (nextOpen) => {
    onOpenChange?.(nextOpen);
    if (!nextOpen) onClose?.();
  };

  const handleChange = (event) => {
    const { name } = event.target;
    let { value } = event.target;

    if (name === 'target_donation') {
      const digits = value.replace(/\D/g, '');
      value = digits ? formatNumber(Number(digits)) : '';
    }

    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setError('');
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    if (!file) return;

    if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
      setError('Format foto sampul harus JPG, PNG, atau WebP.');
      requestAnimationFrame(() => scrollAndFocus(alertRef));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Ukuran foto sampul maksimal 2\u00A0MB.');
      requestAnimationFrame(() => scrollAndFocus(alertRef));
      return;
    }

    setImageFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const sanitizedTarget = form.target_donation.replace(/\D/g, '');
    const nextErrors = {};
    let firstInvalidRef = null;

    if (form.title.trim().length < 5) {
      nextErrors.title = 'Judul kegiatan minimal 5 karakter.';
      firstInvalidRef ??= titleRef;
    }
    if (!sanitizedTarget || Number(sanitizedTarget) < 100_000) {
      nextErrors.target_donation = 'Target donasi minimal Rp\u00A0100.000.';
      firstInvalidRef ??= targetRef;
    }
    if (!form.deadline) {
      nextErrors.deadline = 'Pilih tenggat waktu penggalangan dana.';
      firstInvalidRef ??= deadlineRef;
    }
    if (form.description.trim().length < 20) {
      nextErrors.description = 'Deskripsi kegiatan minimal 20 karakter.';
      firstInvalidRef ??= descriptionRef;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError(Object.values(nextErrors)[0]);
      requestAnimationFrame(() => scrollAndFocus(firstInvalidRef?.current ? firstInvalidRef : alertRef));
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('title', form.title.trim());
      payload.append('description', form.description.trim());
      payload.append('category', form.category);
      payload.append('target_donation', sanitizedTarget);
      payload.append('deadline', form.deadline);
      if (imageFile) payload.append('image', imageFile);

      const result = isEdit ? await api.put(`/projects/${editData.id}`, payload) : await api.post('/projects', payload);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myProjects }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminProjectsAll }),
        queryClient.invalidateQueries({ queryKey: queryKeys.adminStats }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications }),
        queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount }),
      ]);

      toast.success(
        isEdit ? 'Perubahan galang dana berhasil disimpan.' : 'Pengajuan galang dana dikirim untuk ditinjau admin.',
      );
      onSuccess?.(result.data);
    } catch (requestError) {
      const apiErrors = requestError.errors ?? {};
      setError(requestError.message || 'Gagal menyimpan pengajuan galang dana.');
      setFieldErrors(apiErrors);
      requestAnimationFrame(() => {
        if (apiErrors.title) scrollAndFocus(titleRef);
        else if (apiErrors.target_donation) scrollAndFocus(targetRef);
        else if (apiErrors.deadline) scrollAndFocus(deadlineRef);
        else if (apiErrors.description) scrollAndFocus(descriptionRef);
        else scrollAndFocus(alertRef);
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="lg" className="max-w-[860px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Perbarui Galang Dana' : 'Ajukan Galang Dana Baru'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Pastikan informasi kegiatan akurat sebelum dikirim kembali untuk peninjauan admin.'
              : 'Lengkapi rincian kegiatan secara transparan agar admin dapat meninjau sebelum tayang ke publik.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            {error && (
              <div
                ref={alertRef}
                tabIndex={-1}
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
              >
                {error}
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-12">
              <div className="min-w-0 space-y-4 md:col-span-7">
                <div className="grid gap-3.5 sm:grid-cols-12">
                  <div className="space-y-1.5 sm:col-span-7">
                    <label htmlFor="charity-title" className="block text-sm font-semibold text-ink">
                      Judul kegiatan <span className="text-danger">*</span>
                    </label>
                    <input
                      ref={titleRef}
                      id="charity-title"
                      name="title"
                      type="text"
                      autoComplete="off"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="Contoh: Renovasi SD Garut…"
                      minLength={5}
                      maxLength={150}
                      aria-invalid={Boolean(fieldErrors.title)}
                      required
                      className={cn(inputClass, fieldErrors.title && 'border-danger')}
                    />
                    {fieldErrors.title && <p className="text-xs font-medium text-danger">{fieldErrors.title}</p>}
                  </div>

                  <div className="space-y-1.5 sm:col-span-5">
                    <label htmlFor="charity-category" className="block text-sm font-semibold text-ink">
                      Kategori <span className="text-danger">*</span>
                    </label>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          id="charity-category"
                          type="button"
                          className={cn(
                            inputClass,
                            'inline-flex items-center justify-between gap-2 text-left font-medium',
                          )}
                        >
                          <span className="truncate">{categoryLabel(form.category)}</span>
                          <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="z-[60] w-[220px]">
                        {CATEGORIES.map((category) => {
                          const selected = form.category === category.value;
                          return (
                            <DropdownMenuItem
                              key={category.value}
                              onSelect={() => {
                                setForm((prev) => ({ ...prev, category: category.value }));
                                setFieldErrors((prev) => ({ ...prev, category: '' }));
                                setError('');
                              }}
                              className="justify-between"
                            >
                              <span>{category.label}</span>
                              {selected && <Check className="h-4 w-4 text-verified" aria-hidden="true" />}
                            </DropdownMenuItem>
                          );
                        })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="charity-target" className="block text-sm font-semibold text-ink">
                      Target donasi <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-ink-muted">
                        Rp
                      </span>
                      <input
                        ref={targetRef}
                        id="charity-target"
                        name="target_donation"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={form.target_donation}
                        onChange={handleChange}
                        placeholder="10.000.000…"
                        aria-invalid={Boolean(fieldErrors.target_donation)}
                        required
                        className={cn(inputClass, 'pl-11 tabular-nums', fieldErrors.target_donation && 'border-danger')}
                      />
                    </div>
                    {fieldErrors.target_donation ? (
                      <p className="text-xs font-medium text-danger">{fieldErrors.target_donation}</p>
                    ) : (
                      <p className="text-xs text-ink-muted">Minimal Rp&nbsp;100.000.</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="charity-deadline" className="block text-sm font-semibold text-ink">
                      Tenggat waktu <span className="text-danger">*</span>
                    </label>
                    <input
                      ref={deadlineRef}
                      id="charity-deadline"
                      name="deadline"
                      type="date"
                      value={form.deadline}
                      min={isEdit ? undefined : todayISO()}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.deadline)}
                      required
                      className={cn(inputClass, 'tabular-nums', fieldErrors.deadline && 'border-danger')}
                    />
                    {fieldErrors.deadline && <p className="text-xs font-medium text-danger">{fieldErrors.deadline}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="charity-description" className="text-sm font-semibold text-ink">
                      Deskripsi kegiatan <span className="text-danger">*</span>
                    </label>
                    <span className="text-xs text-ink-muted tabular-nums">{form.description.length}/5000</span>
                  </div>
                  <textarea
                    ref={descriptionRef}
                    id="charity-description"
                    name="description"
                    rows={5}
                    minLength={20}
                    maxLength={5000}
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Jelaskan kondisi lapangan, lokasi, penerima manfaat, dan rencana alokasi dana…"
                    aria-invalid={Boolean(fieldErrors.description)}
                    required
                    className={cn(inputClass, 'min-h-[132px] resize-y', fieldErrors.description && 'border-danger')}
                  />
                  {fieldErrors.description ? (
                    <p className="text-xs font-medium text-danger">{fieldErrors.description}</p>
                  ) : (
                    <p className="text-xs text-ink-muted">Minimal 20 karakter.</p>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-4 md:col-span-5 md:border-l md:border-border md:pl-6">
                <div className="space-y-2">
                  <label htmlFor="charity-image" className="block text-sm font-semibold text-ink">
                    Foto sampul <span className="font-normal text-ink-muted">(Opsional)</span>
                  </label>

                  <input
                    ref={fileInputRef}
                    id="charity-image"
                    name="image"
                    type="file"
                    accept={SUPPORTED_IMAGE_TYPES.join(',')}
                    onChange={handleImageChange}
                    className="sr-only"
                    aria-describedby="charity-image-help"
                  />

                  {activeCoverUrl ? (
                    <div className="overflow-hidden rounded-xl border border-border bg-canvas">
                      <div className="aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                        <img
                          src={activeCoverUrl}
                          alt={imageFile ? `Pratinjau ${imageFile.name}` : `Foto sampul ${form.title || 'kegiatan'}`}
                          width={900}
                          height={562}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="space-y-2.5 p-3">
                        <p
                          id="charity-image-help"
                          className="truncate text-xs font-medium text-ink-secondary tabular-nums"
                        >
                          {imageFile
                            ? `${imageFile.name} (${formatFileSize(imageFile.size)})`
                            : 'Foto sampul tersimpan saat ini'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            className="min-h-11 px-3 text-xs sm:min-h-9"
                          >
                            Ganti foto
                          </Button>
                          {imageFile && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setImageFile(null)}
                              className="min-h-11 px-2.5 text-xs text-danger hover:bg-danger-soft hover:text-danger sm:min-h-9"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Batalkan
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-canvas/60 px-4 py-6 text-center">
                      <ImagePlus className="mb-2 h-6 w-6 text-sea" strokeWidth={1.75} aria-hidden="true" />
                      <p className="text-sm font-semibold text-ink">Unggah foto dokumentasi</p>
                      <p id="charity-image-help" className="mt-1 text-xs text-ink-muted">
                        Rasio 16:10 lanskap, JPG/PNG/WebP maksimal 2&nbsp;MB.
                      </p>
                      <Button
                        size="md"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-3.5"
                      >
                        Pilih foto sampul
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-auto border-t border-border pt-3.5 text-xs leading-relaxed text-ink-secondary">
                  {isEdit
                    ? 'Perubahan tercatat di halaman Galang Dana Saya. Setelah disetujui, isi kegiatan dikunci untuk menjaga transparansi donatur.'
                    : 'Pengajuan baru tidak langsung tayang. Admin akan memeriksa detail kegiatan, target dana, dan tenggat sebelum dipublikasikan.'}
                </div>
              </div>
            </div>
          </DialogBody>

          <DialogFooter className="justify-between bg-surface">
            <span className="text-xs text-ink-muted">Pastikan informasi kegiatan dapat dipertanggungjawabkan.</span>
            <div className="flex items-center gap-2.5">
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Kirim untuk Ditinjau'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
