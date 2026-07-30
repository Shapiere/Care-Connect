import {
  ArrowRightIcon,
  CheckCircleIcon,
  HandRaisedIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import styles from './VolunteerPage.module.css';

const STATUS_LABEL = { accepted: 'Diterima', rejected: 'Ditolak', pending: 'Menunggu' };
const REGISTRATION_STEPS = [
  { index: '01', title: 'Pilih kegiatan', description: 'Tentukan charity yang ingin kamu bantu.' },
  { index: '02', title: 'Ceritakan kontribusi', description: 'Bagikan alasan dan pengalaman yang relevan.' },
  { index: '03', title: 'Tunggu tinjauan', description: 'Pemilik kegiatan meninjau pendaftaranmu.' },
];

export default function VolunteerPage() {
  const [searchParams] = useSearchParams();
  const urlProjectId = searchParams.get('project_id') ?? '';

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState('');
  const [projectsReloadKey, setProjectsReloadKey] = useState(0);

  const [selectedProjectId, setSelectedProjectId] = useState(urlProjectId);
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  const [volunteers, setVolunteers] = useState([]);
  const [volunteersLoading, setVolunteersLoading] = useState(false);
  const [volunteersError, setVolunteersError] = useState('');
  const [volunteersReloadKey, setVolunteersReloadKey] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    setProjectsLoading(true);
    setProjectsError('');

    api
      .get('/projects?limit=50', { auth: false, signal: controller.signal })
      .then(({ data }) => setProjects(data ?? []))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setProjects([]);
        setProjectsError('Daftar kegiatan belum dapat dimuat.');
      })
      .finally(() => setProjectsLoading(false));

    return () => controller.abort();
  }, [projectsReloadKey]);

  useEffect(() => {
    if (!selectedProjectId) {
      setVolunteers([]);
      setVolunteersError('');
      return undefined;
    }

    const controller = new AbortController();
    setVolunteersLoading(true);
    setVolunteersError('');

    api
      .get(`/volunteers?project_id=${selectedProjectId}`, { auth: false, signal: controller.signal })
      .then(({ data }) => setVolunteers(data ?? []))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setVolunteers([]);
        setVolunteersError('Daftar relawan belum dapat dimuat.');
      })
      .finally(() => setVolunteersLoading(false));

    return () => controller.abort();
  }, [selectedProjectId, successMsg, volunteersReloadKey]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setFieldErrors({});
    setSuccessMsg('');

    if (!selectedProjectId || !phone || !reason) {
      setErrorMsg('Semua kolom wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/volunteers', { project_id: selectedProjectId, phone, reason });
      setPhone('');
      setReason('');
      setSuccessMsg('Pendaftaran relawan terkirim dan sedang ditinjau admin.');
    } catch (error) {
      setErrorMsg(error.message);
      setFieldErrors(error.errors ?? {});
    } finally {
      setSubmitting(false);
    }
  };

  const badgeClass = (status) =>
    status === 'accepted' ? styles.badgeApproved : status === 'rejected' ? styles.badgeRejected : styles.badgePending;

  const getInitials = (name = '?') =>
    name
      .split(' ')
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();

  const selectedProject = projects.find((project) => String(project.id) === String(selectedProjectId));

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={`container ${styles.headerRail}`}>
          <Link to="/">Beranda</Link>
          <span aria-hidden="true">/</span>
          <span>Relawan</span>
        </div>
        <div className={`container ${styles.headerInner}`}>
          <div>
            <p className={styles.eyebrow}>Bergabung / kontribusi waktu</p>
            <h1>Waktumu bisa menjadi bantuan nyata.</h1>
          </div>
          <aside className={styles.headerBrief}>
            <span>Privasi / koordinasi</span>
            <p>Nomor kontak hanya digunakan untuk koordinasi setelah minat relawanmu ditinjau.</p>
          </aside>
        </div>
      </header>

      <main className="container">
        <section className={styles.processRail} aria-labelledby="volunteer-process-heading">
          <div className={styles.processIntro}>
            <p>Alur pendaftaran</p>
            <h2 id="volunteer-process-heading">Dari minat menjadi kontribusi.</h2>
          </div>
          <ol className={styles.processList}>
            {REGISTRATION_STEPS.map((step) => (
              <li key={step.index}>
                <span>{step.index}</span>
                <strong>{step.title}</strong>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className={styles.layout}>
          <section className={styles.formCard} aria-labelledby="volunteer-form-heading">
            <div className={styles.cardHeader}>
              <div className={styles.cardIconWrap}>
                <HandRaisedIcon aria-hidden="true" />
              </div>
              <div>
                <span className={styles.cardIndex}>01</span>
                <h2 id="volunteer-form-heading" className={styles.cardTitle}>
                  Kirim minat relawan
                </h2>
                <p className={styles.cardSubtitle}>Pilih kegiatan dan ceritakan cara kamu ingin membantu.</p>
              </div>
            </div>

            {successMsg && (
              <div className={styles.successBox} role="status">
                <CheckCircleIcon aria-hidden="true" />
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.privacyNote}>
                <ShieldCheckIcon aria-hidden="true" />
                <p>
                  <strong>Kontak tetap privat</strong>
                  <span>Nomor WhatsApp hanya digunakan untuk koordinasi dan tidak ditampilkan di halaman publik.</span>
                </p>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="project-select">
                  Kegiatan yang dipilih
                </label>
                <select
                  id="project-select"
                  className={styles.select}
                  value={selectedProjectId}
                  onChange={(event) => {
                    setSelectedProjectId(event.target.value);
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  disabled={projectsLoading}
                  required
                >
                  <option value="">{projectsLoading ? 'Memuat kegiatan...' : 'Pilih kegiatan tujuan'}</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
                {projectsError && (
                  <button
                    type="button"
                    className={styles.inlineRetry}
                    onClick={() => setProjectsReloadKey((key) => key + 1)}
                  >
                    {projectsError} Coba lagi
                  </button>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="phone-input">
                  Nomor WhatsApp aktif
                </label>
                <input
                  id="phone-input"
                  type="tel"
                  className={styles.input}
                  placeholder="Contoh: 081234567890"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  required
                />
                <span className={styles.fieldHelp}>Gunakan nomor yang dapat dihubungi oleh pemilik kegiatan.</span>
                {fieldErrors.phone && <span className={styles.fieldError}>{fieldErrors.phone}</span>}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="reason-input">
                  Alasan bergabung
                </label>
                <textarea
                  id="reason-input"
                  className={styles.textarea}
                  placeholder="Ceritakan alasanmu dan pengalaman yang relevan..."
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={5}
                  minLength={10}
                  maxLength={1000}
                  required
                />
                <div className={styles.fieldMeta}>
                  <span className={styles.fieldHelp}>
                    Minimal 10 karakter. Fokus pada kemampuan atau waktu yang bisa diberikan.
                  </span>
                  <span className={styles.characterCount}>{reason.length}/1000</span>
                </div>
                {fieldErrors.reason && <span className={styles.fieldError}>{fieldErrors.reason}</span>}
              </div>

              <button type="submit" className={styles.btnSubmit} disabled={submitting || !selectedProjectId}>
                {submitting ? (
                  <>
                    <span className={styles.spinner} /> Mendaftarkan...
                  </>
                ) : (
                  <>
                    Kirim pendaftaran
                    <ArrowRightIcon aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </section>

          <section className={styles.listCard} aria-labelledby="volunteer-list-heading">
            <div className={styles.cardHeader}>
              <div className={styles.cardIconWrap}>
                <UserGroupIcon aria-hidden="true" />
              </div>
              <div>
                <span className={styles.cardIndex}>02</span>
                <h2 id="volunteer-list-heading" className={styles.cardTitle}>
                  {selectedProjectId ? 'Relawan terdaftar' : 'Direktori relawan'}
                </h2>
                <p className={styles.cardSubtitle}>
                  {selectedProjectId
                    ? `${selectedProject?.title ?? 'Kegiatan terpilih'} · ${volunteers.length} pendaftar`
                    : 'Pilih kegiatan untuk membuka daftar'}
                </p>
              </div>
            </div>

            {volunteersLoading ? (
              <div className={styles.emptyState}>
                <div className={`${styles.spinner} ${styles.spinnerDark}`} />
                <p>Memuat data relawan...</p>
              </div>
            ) : volunteersError ? (
              <div className={styles.emptyState}>
                <UserGroupIcon className={styles.emptyIcon} aria-hidden="true" />
                <p>{volunteersError}</p>
                <button type="button" onClick={() => setVolunteersReloadKey((key) => key + 1)}>
                  Muat ulang
                </button>
              </div>
            ) : !selectedProjectId ? (
              <div className={styles.directoryIdle}>
                <div className={styles.directoryColumns} aria-hidden="true">
                  <span>Relawan</span>
                  <span>Tanggal</span>
                  <span>Status</span>
                </div>
                <p>Belum ada kegiatan dipilih.</p>
              </div>
            ) : volunteers.length === 0 ? (
              <div className={styles.directoryEmpty}>
                <span className={styles.emptyLabel}>Direktori / belum ada catatan</span>
                <h3>Belum ada pendaftar.</h3>
                <p>Kegiatan ini masih membuka kesempatan. Pendaftaranmu dapat menjadi catatan pertama.</p>
              </div>
            ) : (
              <div className={styles.volunteerList}>
                {volunteers.map((volunteer, index) => (
                  <div key={volunteer.id} className={styles.volunteerItem}>
                    <span className={styles.volunteerIndex}>{String(index + 1).padStart(2, '0')}</span>
                    <div className={styles.avatar}>{getInitials(volunteer.user?.name)}</div>
                    <div className={styles.volunteerInfo}>
                      <span className={styles.volunteerName}>{volunteer.user?.name ?? 'Relawan'}</span>
                      <span className={styles.volunteerDate}>{formatDate(volunteer.joined_at)}</span>
                    </div>
                    <span className={`${styles.badge} ${badgeClass(volunteer.status)}`}>
                      {STATUS_LABEL[volunteer.status] ?? 'Menunggu'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
