import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import styles from './VolunteerPage.module.css';

function HandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0" />
      <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2" />
      <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </svg>
  );
}

const STATUS_LABEL = { accepted: 'Diterima', rejected: 'Ditolak', pending: 'Menunggu' };

export default function VolunteerPage() {
  const [searchParams] = useSearchParams();
  const urlProjectId = searchParams.get('project_id') ?? '';

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [selectedProjectId, setSelectedProjectId] = useState(urlProjectId);
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  const [volunteers, setVolunteers] = useState([]);
  const [volunteersLoading, setVolunteersLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/projects?limit=50', { auth: false, signal: controller.signal })
      .then(({ data }) => setProjects(data ?? []))
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedProjectId) {
      setVolunteers([]);
      return undefined;
    }

    const controller = new AbortController();
    setVolunteersLoading(true);
    api
      .get(`/volunteers?project_id=${selectedProjectId}`, { auth: false, signal: controller.signal })
      .then(({ data }) => setVolunteers(data ?? []))
      .catch(() => setVolunteers([]))
      .finally(() => setVolunteersLoading(false));

    return () => controller.abort();
  }, [selectedProjectId, successMsg]);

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

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Bergabung Bersama Kami"
        title="Daftar Relawan"
        subtitle="Jadilah bagian dari gerakan sosial nyata. Daftarkan diri dan mulai berkontribusi."
        breadcrumb={[{ label: 'Beranda', href: '/' }, { label: 'Relawan' }]}
        icon={<HandIcon />}
      />

      <div className="container">
        <div className={styles.layout}>
          <div className={styles.formCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconWrap}>
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <div>
                <h2 className={styles.cardTitle}>Daftarkan Dirimu</h2>
                <p className={styles.cardSubtitle}>Isi data di bawah untuk bergabung sebagai relawan</p>
              </div>
            </div>

            {successMsg && (
              <div className={styles.successBox} role="status">
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className={styles.errorBox} role="alert">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="project-select">
                  Pilih Charity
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
                >
                  <option value="">{projectsLoading ? 'Memuat charity...' : '-- Pilih charity tujuan --'}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="phone-input">
                  Nomor WhatsApp Aktif
                </label>
                <input
                  id="phone-input"
                  type="tel"
                  className={styles.input}
                  placeholder="Contoh: 081234567890"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
                {fieldErrors.phone && <span className={styles.fieldError}>{fieldErrors.phone}</span>}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="reason-input">
                  Alasan Bergabung
                </label>
                <textarea
                  id="reason-input"
                  className={styles.textarea}
                  placeholder="Ceritakan alasan kamu ingin menjadi relawan dan pengalaman yang relevan..."
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={4}
                  maxLength={1000}
                />
                {fieldErrors.reason && <span className={styles.fieldError}>{fieldErrors.reason}</span>}
              </div>

              <button type="submit" className={styles.btnSubmit} disabled={submitting || !selectedProjectId}>
                {submitting ? (
                  <>
                    <span className={styles.spinner} /> Mendaftarkan...
                  </>
                ) : (
                  'Daftar Sekarang'
                )}
              </button>
            </form>
          </div>

          <div className={styles.listCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIconWrap}>
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <h2 className={styles.cardTitle}>{selectedProjectId ? 'Relawan Terdaftar' : 'Daftar Relawan'}</h2>
                <p className={styles.cardSubtitle}>
                  {selectedProjectId ? `${volunteers.length} relawan terdaftar` : 'Pilih charity untuk melihat relawan'}
                </p>
              </div>
            </div>

            {volunteersLoading ? (
              <div className={styles.emptyState}>
                <div className={styles.spinner} style={{ margin: '0 auto 12px' }} />
                <p>Memuat data relawan...</p>
              </div>
            ) : !selectedProjectId ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>👥</div>
                <p>Pilih charity di sebelah kiri untuk melihat daftar relawan yang sudah terdaftar.</p>
              </div>
            ) : volunteers.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>🙋</div>
                <p>Belum ada relawan untuk charity ini. Jadilah yang pertama!</p>
              </div>
            ) : (
              <div className={styles.volunteerList}>
                {volunteers.map((v, index) => (
                  <div key={v.id} className={styles.volunteerItem} style={{ animationDelay: `${index * 0.06}s` }}>
                    <div className={styles.avatar}>{getInitials(v.user?.name)}</div>
                    <div className={styles.volunteerInfo}>
                      <span className={styles.volunteerName}>{v.user?.name ?? 'Relawan'}</span>
                      <span className={styles.volunteerDate}>{formatDate(v.joined_at)}</span>
                    </div>
                    <span className={`${styles.badge} ${badgeClass(v.status)}`}>
                      {STATUS_LABEL[v.status] ?? 'Menunggu'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
