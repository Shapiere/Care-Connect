import { ATLAS_VIEWBOX, projectCoord } from './indonesiaGeo.js';

/**
 * Pemetaan wilayah Nusantara & koordinat peta untuk viewBox 0..1000 x 0..390.
 *
 * Setiap wilayah menyimpan koordinat geografis asli (`lon`, `lat`) dan
 * menurunkan `x`/`y` melalui `projectCoord` agar seluruh pin mendarat presisi
 * di daratan kepulauan Indonesia pada `NusantaraAtlasMap`.
 */
export { ATLAS_VIEWBOX };

const RAW_REGIONS = [
  {
    key: 'sumatera_barat',
    label: 'Sumatera Barat',
    shortLabel: 'Sumbar',
    lon: 100.62,
    lat: -0.78,
    coords: '0.78°LS, 100.6°BT',
    keywords: ['sumbar', 'sumatera barat', 'padang', 'bukittinggi', 'agam', 'mentawai', 'sumatera'],
  },
  {
    key: 'jawa_barat',
    label: 'Jawa Barat',
    shortLabel: 'Garut, Jabar',
    lon: 107.9,
    lat: -7.22,
    coords: '7.22°LS, 107.9°BT',
    keywords: ['garut', 'jawa barat', 'jabar', 'bandung', 'bogor', 'cianjur', 'sukabumi', 'tasikmalaya'],
  },
  {
    key: 'kalimantan',
    label: 'Kalimantan',
    shortLabel: 'Kalimantan',
    lon: 113.92,
    lat: -1.68,
    coords: '1.68°LS, 113.9°BT',
    keywords: ['kalimantan', 'borneo', 'balikpapan', 'samarinda', 'palangkaraya', 'pontianak', 'banjarmasin'],
  },
  {
    key: 'sulawesi_tengah',
    label: 'Sulawesi Tengah',
    shortLabel: 'Sulteng',
    lon: 119.87,
    lat: -0.9,
    coords: '0.90°LS, 119.9°BT',
    keywords: ['sulawesi', 'sulteng', 'palu', 'donggala', 'poso', 'makassar', 'manado'],
  },
  {
    key: 'ntt',
    label: 'Nusa Tenggara Timur',
    shortLabel: 'NTT',
    lon: 121.4,
    lat: -8.65,
    coords: '8.65°LS, 121.4°BT',
    keywords: ['ntt', 'nusa tenggara', 'kupang', 'flores', 'sumba', 'timor', 'lombok', 'ntb'],
  },
  {
    key: 'nasional',
    label: 'Nasional',
    shortLabel: 'Nasional',
    lon: 110.37,
    lat: -7.45,
    coords: '7.45°LS, 110.4°BT',
    keywords: ['nasional', 'indonesia', 'nusantara', 'jawa tengah', 'yogyakarta', 'jakarta', 'pelosok'],
  },
];

export const REGIONS = RAW_REGIONS.map((region) => {
  const { x, y } = projectCoord(region.lon, region.lat);
  return { ...region, x, y };
});

const REGION_BY_KEY = Object.fromEntries(REGIONS.map((region) => [region.key, region]));

/** Pemetaan eksplisit untuk 8 kampanye seed CareConnect. */
const SEEDED_PROJECT_REGIONS = {
  'a1000000-0000-4000-8000-000000000001': 'jawa_barat',
  'a1000000-0000-4000-8000-000000000002': 'sulawesi_tengah',
  'a1000000-0000-4000-8000-000000000003': 'ntt',
  'a1000000-0000-4000-8000-000000000004': 'sumatera_barat',
  'a1000000-0000-4000-8000-000000000005': 'nasional',
  'a1000000-0000-4000-8000-000000000006': 'kalimantan',
  'a1000000-0000-4000-8000-000000000007': 'nasional',
  'a1000000-0000-4000-8000-000000000008': 'nasional',
};

export function getRegionByKey(key) {
  return REGION_BY_KEY[key] ?? REGION_BY_KEY.nasional;
}

/** Menentukan wilayah kampanye berdasarkan ID seed atau kata kunci judul & deskripsi. */
export function getProjectRegion(project) {
  if (!project) return REGION_BY_KEY.nasional;

  const seededKey = SEEDED_PROJECT_REGIONS[project.id];
  if (seededKey) return REGION_BY_KEY[seededKey];

  const haystack = `${project.title ?? ''} ${project.description ?? ''}`.toLowerCase();
  for (const region of REGIONS) {
    if (region.key === 'nasional') continue;
    if (region.keywords.some((keyword) => haystack.includes(keyword))) {
      return region;
    }
  }

  return REGION_BY_KEY.nasional;
}

/** Mengelompokkan daftar kampanye per wilayah untuk pin peta Nusantara. */
export function groupProjectsByRegion(projects = []) {
  const buckets = new Map();

  for (const project of projects) {
    const region = getProjectRegion(project);
    const entry = buckets.get(region.key) ?? {
      region,
      projects: [],
      collected: 0,
      target: 0,
    };
    entry.projects.push(project);
    entry.collected += Number(project.current_donation ?? 0);
    entry.target += Number(project.target_donation ?? 0);
    buckets.set(region.key, entry);
  }

  return REGIONS.map((region) => buckets.get(region.key)).filter(Boolean);
}
