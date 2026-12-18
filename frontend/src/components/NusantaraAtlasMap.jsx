import { motion } from 'motion/react';
import { useId, useMemo, useRef } from 'react';
import { cn } from '../lib/cn';
import { ATLAS_VIEWBOX, INDONESIA_PROVINCES, NEIGHBOR_LANDMASS_PATH, projectCoord } from '../lib/indonesiaGeo';
import { REGIONS, getProjectRegion, groupProjectsByRegion } from '../lib/regions';

const EQUATOR_Y = projectCoord(95, 0).y;
const GRATICULE_X = [105, 120, 135].map((lon) => projectCoord(lon, 0).x);
const GRATICULE_Y = [projectCoord(95, -6).y];

/** Posisi pil label aktif per wilayah agar selalu bersih dari garis suar dan garis pantai utama. */
const PIN_LABEL_POSITIONS = {
  sumatera_barat: 'left-full ml-2.5 top-1/2 -translate-y-1/2',
  jawa_barat: 'right-full mr-2.5 top-1/2 -translate-y-1/2',
  nasional: 'top-full mt-2 left-1/2 -translate-x-1/2',
  kalimantan: 'top-full mt-2 left-1/2 -translate-x-1/2',
  sulawesi_tengah: 'left-full ml-2.5 top-1/2 -translate-y-1/2',
  ntt: 'top-full mt-2 left-1/2 -translate-x-1/2',
};

/** Rute koridor terbuka untuk garis suar di viewBox 1000x390 menuju kartu dossier. */
const CONNECTOR_ELBOWS = {
  sumatera_barat: { elbowX: 196, elbowY: 42 },
  kalimantan: { elbowX: 472, elbowY: 42 },
  sulawesi_tengah: { elbowX: 590, elbowY: 42 },
  jawa_barat: { elbowX: 332, elbowY: 244 },
  nasional: { elbowX: 382, elbowY: 244 },
  ntt: { elbowX: 604, elbowY: 268 },
};

function getConnectorGeometry(pin) {
  if (!pin) return null;
  const route = CONNECTOR_ELBOWS[pin.key] ?? {
    elbowX: Math.min(pin.x + 54, 916),
    elbowY: pin.y > 210 ? 244 : 42,
  };
  const endX = ATLAS_VIEWBOX.width + 44;
  return {
    path: `M ${pin.x} ${pin.y} L ${route.elbowX} ${route.elbowY} L ${endX} ${route.elbowY}`,
    endX,
    endY: route.elbowY,
  };
}

export default function NusantaraAtlasMap({ projects = [], activeProject, onSelectProject, loading = false }) {
  const clipId = useId();
  const pinButtonRefs = useRef([]);

  const regionBuckets = useMemo(() => groupProjectsByRegion(projects), [projects]);
  const activeRegion = useMemo(
    () => (activeProject ? getProjectRegion(activeProject) : (regionBuckets[0]?.region ?? REGIONS[0])),
    [activeProject, regionBuckets],
  );

  const connector = useMemo(() => getConnectorGeometry(activeRegion), [activeRegion]);

  const handleSelectBucket = (bucket) => {
    if (!bucket?.projects?.length || !onSelectProject) return;
    const isSameRegion = activeProject && getProjectRegion(activeProject).key === bucket.region.key;
    if (isSameRegion && bucket.projects.length > 1) {
      const currentIdx = bucket.projects.findIndex((item) => item.id === activeProject.id);
      const nextProject = bucket.projects[(currentIdx + 1) % bucket.projects.length];
      onSelectProject(nextProject);
      return;
    }
    onSelectProject(bucket.projects[0]);
  };

  const handlePinKeyDown = (event, index) => {
    if (!regionBuckets.length) return;
    let nextIndex = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % regionBuckets.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + regionBuckets.length) % regionBuckets.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = regionBuckets.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      pinButtonRefs.current[nextIndex]?.focus();
      onSelectProject?.(regionBuckets[nextIndex].projects[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        className="relative hidden overflow-x-clip md:block lg:overflow-visible"
        role="group"
        aria-label="Peta interaktif lokasi kegiatan sosial di Indonesia"
      >
        <div className="relative aspect-[1000/390] w-full select-none">
          <svg
            viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`}
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x="0" y="0" width={ATLAS_VIEWBOX.width} height={ATLAS_VIEWBOX.height} />
              </clipPath>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              <g stroke="#2a6274" strokeWidth="0.9" opacity="0.18" strokeDasharray="3 7">
                {GRATICULE_X.map((x) => (
                  <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={ATLAS_VIEWBOX.height} />
                ))}
                {GRATICULE_Y.map((y) => (
                  <line key={`gy-${y}`} x1={0} y1={y} x2={ATLAS_VIEWBOX.width} y2={y} />
                ))}
              </g>

              <line
                x1={0}
                y1={EQUATOR_Y}
                x2={ATLAS_VIEWBOX.width}
                y2={EQUATOR_Y}
                stroke="#2a6274"
                strokeWidth="1"
                opacity="0.32"
                strokeDasharray="4 6"
              />

              <path d={NEIGHBOR_LANDMASS_PATH} fill="#10313d" stroke="#18404e" strokeWidth="0.6" />
            </g>

            {/* Dua lapis: garis pantai luar tegas lalu batas provinsi tipis di atasnya agar tidak ada celah. */}
            <g fill="#174453" stroke="#458ba0" strokeWidth="1.6" strokeLinejoin="round">
              {INDONESIA_PROVINCES.map((d, index) => (
                <path key={`coast-${index}`} d={d} />
              ))}
            </g>
            <g fill="#174453" stroke="#225868" strokeWidth="0.55" strokeLinejoin="round">
              {INDONESIA_PROVINCES.map((d, index) => (
                <path key={`prov-${index}`} d={d} />
              ))}
            </g>

            {!loading && connector && regionBuckets.length > 0 && (
              <g>
                <motion.path
                  key={activeRegion.key}
                  d={connector.path}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.3 }}
                  animate={{ pathLength: 1, opacity: 0.88 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                />
                <circle cx={connector.endX} cy={connector.endY} r="3" fill="#f59e0b" opacity="0.92" />
              </g>
            )}

            {!loading &&
              regionBuckets.map((bucket) => {
                const isActive = bucket.region.key === activeRegion?.key;
                return (
                  <g
                    key={`beacon-${bucket.region.key}`}
                    transform={`translate(${bucket.region.x}, ${bucket.region.y})`}
                  >
                    {isActive ? (
                      <>
                        <circle r="15" fill="#f59e0b" opacity="0.16" />
                        <circle r="9.5" fill="#f59e0b" opacity="0.28" />
                        <circle r="5" fill="#f59e0b" stroke="#0d2933" strokeWidth="1.8" />
                      </>
                    ) : (
                      <>
                        <circle r="9" fill="#5eead4" opacity="0.16" />
                        <circle r="3.8" fill="#5eead4" stroke="#0d2933" strokeWidth="1.4" />
                      </>
                    )}
                  </g>
                );
              })}
          </svg>

          {!loading &&
            regionBuckets.map((bucket, index) => {
              const { region } = bucket;
              const isActive = region.key === activeRegion?.key;
              const leadProject = bucket.projects[0];
              const count = bucket.projects.length;
              const leftPct = (region.x / ATLAS_VIEWBOX.width) * 100;
              const topPct = (region.y / ATLAS_VIEWBOX.height) * 100;
              const labelPos = PIN_LABEL_POSITIONS[region.key] ?? 'left-full ml-2.5 top-1/2 -translate-y-1/2';

              return (
                <div
                  key={region.key}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={cn('absolute -translate-x-1/2 -translate-y-1/2', isActive ? 'z-20' : 'z-10 hover:z-20')}
                >
                  <button
                    ref={(el) => {
                      pinButtonRefs.current[index] = el;
                    }}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`${region.label}: ${count} kegiatan aktif. Utama: ${leadProject.title}`}
                    onMouseEnter={() => {
                      if (!isActive) onSelectProject?.(leadProject);
                    }}
                    onFocus={() => {
                      if (!isActive) onSelectProject?.(leadProject);
                    }}
                    onClick={() => handleSelectBucket(bucket)}
                    onKeyDown={(event) => handlePinKeyDown(event, index)}
                    className={cn(
                      'group relative flex h-11 w-11 items-center justify-center rounded-full',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright',
                    )}
                  >
                    <span className="sr-only">{region.label}</span>
                    {!isActive && (
                      <span
                        aria-hidden="true"
                        className="h-6 w-6 rounded-full border border-transparent transition-[border-color,transform] duration-150 ease-[var(--ease-atlas)] group-hover:scale-110 group-hover:border-verified-light/70"
                      />
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute whitespace-nowrap rounded-full border border-beacon-bright bg-beacon-bright px-2.5 py-1 text-xs font-semibold text-sea',
                          'transition-[opacity,transform] duration-200 ease-[var(--ease-atlas)]',
                          labelPos,
                        )}
                      >
                        <span>{region.shortLabel}</span>
                        {count > 1 && (
                          <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-sea/15 px-1.5 text-xs text-sea tabular-nums">
                            {count}
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
        </div>

        {!loading && regionBuckets.length > 1 && (
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-sea-muted">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-beacon-bright" aria-hidden="true" />
              <span>Lokasi aktif</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-verified-light" aria-hidden="true" />
              <span>Titik wilayah lain, klik untuk meninjau</span>
            </span>
          </div>
        )}
      </div>

      {!loading && regionBuckets.length > 0 && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:hidden"
          role="group"
          aria-label="Pilih wilayah kegiatan"
        >
          {regionBuckets.map((bucket) => {
            const { region } = bucket;
            const isActive = region.key === activeRegion?.key;
            return (
              <button
                key={region.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectBucket(bucket)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold',
                  'transition-[background-color,border-color,color] duration-150 ease-[var(--ease-atlas)]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beacon-bright',
                  isActive
                    ? 'border-beacon-bright bg-beacon-bright text-sea'
                    : 'border-sea-border bg-sea-elevated text-white hover:border-verified-light',
                )}
              >
                <span>{region.shortLabel}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-xs tabular-nums',
                    isActive ? 'bg-sea/15 text-sea' : 'bg-sea/70 text-verified-light',
                  )}
                >
                  {bucket.projects.length}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
