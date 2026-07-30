import { MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateCharityModal from '../components/CreateCharityModal';
import ProjectCard from '../components/ProjectCard';
import { SkeletonGroup, SkeletonProjectCard } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/categories';
import styles from './ProjectPage.module.css';

const PAGE_SIZE = 12;

// Sebanyak kartu yang akan datang, supaya tinggi grid tidak berubah saat data tiba.
const SKELETON_CARDS = Array.from({ length: PAGE_SIZE }, (_, index) => index);

export default function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Pencarian dikerjakan di server, jadi input di-debounce agar tidak
  // menembak endpoint setiap ketikan.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProjects = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (category) params.set('category', category);

      try {
        const { data, meta: pageMeta } = await api.get(`/projects?${params}`, { auth: false, signal });
        setProjects(data ?? []);
        setMeta(pageMeta ?? { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, category],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchProjects(controller.signal);
    return () => controller.abort();
  }, [fetchProjects]);

  const handleGalangDana = () => {
    if (user) setShowCreateModal(true);
    else navigate('/login?redirect=%2Fprojects');
  };

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={`container ${styles.headerRail}`}>
          <span>Direktori kegiatan</span>
        </div>
        <div className={`container ${styles.headerInner}`}>
          <p className={styles.eyebrow}>Charity terverifikasi</p>
          <h1>
            Temukan aksi yang layak <em>kamu dukung.</em>
          </h1>
        </div>
      </header>

      <div className={`container ${styles.content}`}>
        <div className={styles.controls}>
          <div className={styles.searchWrapper}>
            <div className={styles.searchIconBox}>
              <MagnifyingGlassIcon className={styles.searchIcon} aria-hidden="true" />
            </div>
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Cari charity..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Cari charity"
            />
          </div>
          <button type="button" className={styles.createButton} onClick={handleGalangDana}>
            <PlusIcon aria-hidden="true" /> Galang dana
          </button>
        </div>

        <div className={styles.filterChips} role="group" aria-label="Filter kategori charity">
          <button
            type="button"
            className={`${styles.chip} ${category === '' ? styles.chipActive : ''}`}
            aria-pressed={category === ''}
            onClick={() => {
              setCategory('');
              setPage(1);
            }}
          >
            Semua
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`${styles.chip} ${category === c.value ? styles.chipActive : ''}`}
              aria-pressed={category === c.value}
              onClick={() => {
                setCategory(c.value);
                setPage(1);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        {flash && (
          <div className={styles.flash} role="status">
            {flash}
          </div>
        )}

        {loading && (
          <SkeletonGroup className={styles.grid} label="Memuat charity...">
            {SKELETON_CARDS.map((key) => (
              <SkeletonProjectCard key={key} />
            ))}
          </SkeletonGroup>
        )}
        {error && (
          <div className={styles.errorState} role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-outline" onClick={() => fetchProjects()}>
              Coba lagi
            </button>
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className={styles.emptyState}>
            <p>
              {debouncedSearch || category
                ? 'Tidak ada charity yang cocok dengan filter ini.'
                : 'Belum ada charity yang tayang.'}
            </p>
            {(debouncedSearch || category) && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSearch('');
                  setCategory('');
                }}
              >
                Hapus filter
              </button>
            )}
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <>
            <div className={styles.grid}>
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <nav className={styles.pagination} aria-label="Navigasi halaman">
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={meta.page <= 1}
                >
                  ← Sebelumnya
                </button>
                <span className={styles.pageInfo}>
                  Halaman {meta.page} dari {meta.totalPages}
                </span>
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={meta.page >= meta.totalPages}
                >
                  Berikutnya →
                </button>
              </nav>
            )}
          </>
        )}

        {showCreateModal && (
          <CreateCharityModal
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => {
              setShowCreateModal(false);
              setFlash('Galang dana berhasil dibuat dan sedang menunggu persetujuan admin.');
            }}
          />
        )}
      </div>
    </div>
  );
}
