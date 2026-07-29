import styles from './Skeleton.module.css';

// Lebar dibuat tidak seragam supaya deretan balok terbaca sebagai paragraf,
// bukan sebagai tabel.
const TEXT_LINE_WIDTHS = ['100%', '92%', '78%', '64%', '86%'];

/**
 * Balok penanda tempat konten yang belum datang.
 *
 * Ukuran dititipkan lewat prop, bukan class turunan, karena setiap pemakai
 * perlu meniru dimensi kontennya sendiri — satu class CSS per ukuran hanya akan
 * menumpuk class sekali pakai.
 */
export function Skeleton({ width = '100%', height = 16, radius = 'var(--radius-sm)', className = '' }) {
  return (
    <span
      // Murni dekoratif: yang dibaca screen reader adalah label di SkeletonGroup.
      aria-hidden="true"
      className={className ? `${styles.block} ${className}` : styles.block}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

/**
 * Pembungkus wajib untuk setiap area skeleton.
 *
 * Mengganti teks "Memuat..." dengan balok abu-abu menghapus satu-satunya
 * petunjuk yang tadinya sampai ke pengguna screen reader. Wrapper ini
 * mengembalikannya lewat teks khusus screen reader sekaligus menandai area
 * sebagai sedang sibuk, jadi skeleton tidak menurunkan aksesibilitas.
 *
 * `className` diisi class layout milik halaman (grid/list) supaya kerangkanya
 * menempati ruang yang persis sama dengan konten aslinya.
 */
export function SkeletonGroup({ label = 'Memuat...', className = '', children }) {
  return (
    <div className={className || undefined} role="status" aria-busy="true">
      <span className={styles.srOnly}>{label}</span>
      {children}
    </div>
  );
}

/** Beberapa baris teks bertumpuk, mis. deskripsi atau paragraf pendek. */
export function SkeletonText({ lines = 3, height = 16, gap = 10, className = '' }) {
  return (
    <div className={className ? `${styles.text} ${className}` : styles.text} style={{ gap }}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={TEXT_LINE_WIDTHS[index % TEXT_LINE_WIDTHS.length]} height={height} />
      ))}
    </div>
  );
}

/** Kerangka satu kartu charity: gambar 16/9, judul, deskripsi, progres, tombol. */
export function SkeletonProjectCard() {
  return (
    <div className={styles.card}>
      <Skeleton className={styles.cardImage} height="auto" radius="0" />

      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>
          <Skeleton height={19} width="82%" />
        </div>

        <SkeletonText lines={2} height={16} gap={8} />

        <div className={styles.cardProgress}>
          <div className={styles.cardProgressRow}>
            <Skeleton width={62} height={12} />
            <Skeleton width={96} height={12} />
          </div>
          <div className={styles.cardProgressAmount}>
            <Skeleton width="45%" height={20} />
          </div>
          <Skeleton height={6} radius="var(--radius-full)" />
          <div className={styles.cardProgressRow}>
            <Skeleton width={36} height={12} />
            <Skeleton width={74} height={12} />
          </div>
        </div>
      </div>

      <div className={styles.cardFooter}>
        <Skeleton height={43} />
      </div>
    </div>
  );
}

/** Baris daftar berbingkai: avatar bulat, beberapa baris teks, nilai di kanan. */
export function SkeletonListItem({ avatarSize = 44, lines = 2, trailing = true }) {
  return (
    <div className={styles.listItem}>
      <Skeleton width={avatarSize} height={avatarSize} radius="var(--radius-full)" />

      <div className={styles.listInfo}>
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} width={index === 0 ? '62%' : '38%'} height={index === 0 ? 16 : 12} />
        ))}
      </div>

      {trailing && (
        <div className={styles.listTrailing}>
          <Skeleton width={90} height={16} />
          <Skeleton width={64} height={22} radius="var(--radius-full)" />
        </div>
      )}
    </div>
  );
}

/** Satu baris berisi beberapa sel berdampingan; `widths` menentukan lebar tiap sel. */
export function SkeletonTableRow({ widths = ['28%', '22%', '18%', '14%'], height = 14, className = '' }) {
  return (
    <div className={className ? `${styles.tableRow} ${className}` : styles.tableRow}>
      {widths.map((width, index) => (
        <Skeleton key={index} width={width} height={height} />
      ))}
    </div>
  );
}
