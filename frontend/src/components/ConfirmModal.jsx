import useModalBehavior from '../hooks/useModalBehavior';
import styles from './ConfirmModal.module.css';

export default function ConfirmModal({ isOpen, ...props }) {
  if (!isOpen) return null;
  return <ConfirmDialog {...props} />;
}

// Dipisah supaya hook tidak dipanggil secara kondisional saat modal tertutup.
function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Hapus',
  loadingLabel = 'Menghapus...',
  onConfirm,
  onCancel,
  isLoading,
}) {
  const { ref, onOverlayClick } = useModalBehavior(onCancel);

  return (
    <div className={styles.overlay} onClick={onOverlayClick}>
      <div
        className={styles.modal}
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
      >
        <div className={styles.content}>
          <h2 className={styles.title} id="confirm-title">
            {title}
          </h2>
          <p className={styles.message} id="confirm-message">
            {message}
          </p>
        </div>
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn} onClick={onCancel} disabled={isLoading}>
            Batal
          </button>
          <button type="button" className={styles.confirmBtn} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
