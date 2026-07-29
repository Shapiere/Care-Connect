import {
  AcademicCapIcon,
  BuildingOffice2Icon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  GlobeAsiaAustraliaIcon,
  HeartIcon,
  HomeModernIcon,
  SparklesIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { projectImageUrl } from '../lib/api';
import { categoryLabel, categoryStyle } from '../lib/categories';
import { daysUntil, formatRupiahShort, progressPercent } from '../lib/format';
import DonationModal from './DonationModal';
import styles from './ProjectCard.module.css';

/**
 * Peta ikon tinggal di sini, bukan di lib/categories.js, supaya modul data
 * kategori tetap bebas dari dependensi React dan bisa dipakai di mana saja.
 */
const CATEGORY_ICONS = {
  PENDIDIKAN: AcademicCapIcon,
  KESEHATAN: HeartIcon,
  LINGKUNGAN: GlobeAsiaAustraliaIcon,
  BENCANA_ALAM: ExclamationTriangleIcon,
  SOSIAL: UserGroupIcon,
  PANTI_ASUHAN: HomeModernIcon,
  INFRASTRUKTUR: BuildingOffice2Icon,
  LAINNYA: SparklesIcon,
};

/**
 * Pengganti area gambar untuk project yang belum mengunggah foto.
 *
 * Versi sebelumnya cuma kotak hijau berisi judul melayang, jadi terbaca seperti
 * gambar gagal dimuat — dan judul itu menembus overlay "Tercapai" sehingga dua
 * lapis teks saling tindih. Sekarang isinya murni dekoratif dan warnanya ikut
 * kategori, jadi jelas terlihat disengaja.
 *
 * `label` hanya diisi bila placeholder ini memang menggantikan gambar bermakna;
 * tanpa label ia diperlakukan dekoratif, setara <img alt="">.
 */
export function CategoryImageFallback({ category, label }) {
  const { background, color } = categoryStyle(category);
  const Icon = CATEGORY_ICONS[category] ?? CATEGORY_ICONS.LAINNYA;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };

  return (
    <div className={styles.imageFallback} style={{ '--fallback-bg': background, '--fallback-fg': color }} {...a11y}>
      <Icon className={styles.imageFallbackIcon} aria-hidden="true" />
    </div>
  );
}

/**
 * Menerima satu objek `project` sesuai bentuk response API.
 *
 * Versi sebelumnya menerima 12 prop lepas untuk mendukung "dua bentuk data",
 * padahal salah satunya (data statis dari data.js) sudah lama tidak ada.
 */
function ProjectCard({ project }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const { id, title, description, category, deadline } = project;
  const collected = Number(project.current_donation ?? 0);
  const target = Number(project.target_donation ?? 0);
  const percent = progressPercent(collected, target);
  const isCompleted = percent >= 100;
  const daysLeft = daysUntil(deadline);
  const imageUrl = imageFailed ? null : projectImageUrl(project.image_url);

  const deadlineLabel =
    daysLeft === null ? '—' : daysLeft > 0 ? `${daysLeft} hari lagi` : daysLeft === 0 ? 'Hari ini' : 'Selesai';

  const handleDonate = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/projects/${id}`)}`);
      return;
    }
    setShowModal(true);
  };

  return (
    <>
      <div className={styles.card}>
        <Link to={`/projects/${id}`} className={styles.imageLink}>
          <div className={styles.imageWrapper}>
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={title}
                className={styles.image}
                loading="lazy"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <CategoryImageFallback category={category} label={title} />
            )}
            <span className={styles.categoryBadge} style={categoryStyle(category)}>
              {categoryLabel(category)}
            </span>
            {daysLeft !== null && !isCompleted && (
              <span className={`${styles.deadlineBadge} ${daysLeft <= 7 ? styles.deadlineBadgeUrgent : ''}`}>
                {daysLeft > 0 ? `${daysLeft}h lagi` : daysLeft === 0 ? 'Hari ini!' : 'Berakhir'}
              </span>
            )}
            {isCompleted && (
              <div className={styles.completedOverlay}>
                <span className={styles.completedBadge}>
                  <CheckCircleIcon className={styles.completedIcon} aria-hidden="true" />
                  Tercapai!
                </span>
              </div>
            )}
          </div>
        </Link>

        <div className={styles.body}>
          <h3 className={styles.title}>
            <Link to={`/projects/${id}`} className={styles.titleLink}>
              {title}
            </Link>
          </h3>
          <p className={styles.description}>{description}</p>

          <div className={styles.progressWrapper}>
            <div className={styles.progressInfo}>
              <span className={styles.progressCollectedLabel}>Terkumpul</span>
              <span className={styles.progressTarget}>Target {formatRupiahShort(target)}</span>
            </div>
            <div className={styles.progressCollectedAmount}>{formatRupiahShort(collected)}</div>
            <div
              className={styles.progressBar}
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progres donasi ${title}`}
            >
              <div className={styles.progressFill} style={{ width: `${percent}%` }} />
            </div>
            <div className={styles.progressFooter}>
              <span className={styles.progressPercent}>{percent}%</span>
              <span className={styles.progressDays}>{deadlineLabel}</span>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            onClick={handleDonate}
            className={styles.btnDonasi}
            title={user ? 'Klik untuk berdonasi ke project ini' : 'Login terlebih dahulu untuk berdonasi'}
          >
            Donasi Sekarang
          </button>
        </div>
      </div>

      {showModal && <DonationModal projectId={id} projectTitle={title} onClose={() => setShowModal(false)} />}
    </>
  );
}

export default ProjectCard;
