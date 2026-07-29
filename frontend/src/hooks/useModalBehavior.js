import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Perilaku dasar yang wajib dimiliki setiap dialog:
 * tutup dengan Escape, kunci scroll halaman, fokus terkurung di dalam dialog,
 * dan fokus dikembalikan ke elemen pemicu saat ditutup.
 *
 * Sebelumnya tiga modal di aplikasi ini menanganinya sendiri-sendiri dan dua di
 * antaranya tidak bisa ditutup dengan keyboard sama sekali.
 */
export function useModalBehavior(onClose) {
  const ref = useRef(null);

  useEffect(() => {
    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const node = ref.current;
    node?.querySelector(FOCUSABLE)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !node) return;

      const items = Array.from(node.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [onClose]);

  /** Dipasang di overlay: klik di luar kotak dialog menutup dialog. */
  const onOverlayClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return { ref, onOverlayClick };
}

export default useModalBehavior;
