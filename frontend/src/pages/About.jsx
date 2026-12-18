import { ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';

const AUDIT_STAGES = [
  {
    stage: 'Tahap 1',
    title: 'Pengajuan kegiatan',
    from: { label: 'Draf', variant: 'neutral' },
    to: { label: 'Menunggu', variant: 'pending' },
    description:
      'Penggalang melengkapi judul, kategori, target dana, tenggat waktu, cerita lapangan, serta foto sampul. Pengajuan masuk antrean privat dan tidak dapat diakses publik.',
  },
  {
    stage: 'Tahap 2',
    title: 'Peninjauan admin',
    from: { label: 'Menunggu', variant: 'pending' },
    to: { label: 'Tayang', variant: 'verified' },
    description:
      'Admin memeriksa kelayakan kegiatan sebelum menayangkannya. Begitu berstatus tayang, rincian kampanye dikunci bagi pemilik agar janji kepada donatur tidak berubah.',
  },
  {
    stage: 'Tahap 3',
    title: 'Kontribusi & bukti',
    from: { label: 'Bukti', variant: 'neutral' },
    to: { label: 'Menunggu', variant: 'pending' },
    description:
      'Donatur (dengan akun maupun tamu) mengunggah gambar bukti transfer yang divalidasi jenis berkas dan di-re-encode dengan Sharp. Relawan mendaftar pada kegiatan aktif.',
  },
  {
    stage: 'Tahap 4',
    title: 'Verifikasi & saldo',
    from: { label: 'Menunggu', variant: 'pending' },
    to: { label: 'Terverifikasi', variant: 'verified' },
    description:
      'Admin memeriksa bukti secara manual di panel audit. Total dana kampanye tidak pernah di-increment manual, melainkan dihitung ulang dari agregasi donasi berhasil.',
  },
];

const DATA_BOUNDARIES = [
  {
    entity: 'Kampanye',
    publicScope: 'Judul, cerita, kategori, target, progres terverifikasi, nama penggalang (khusus status tayang).',
    protectedScope: 'Pengajuan tertunda, catatan penolakan, dan berkas foto sampul sebelum disetujui admin.',
  },
  {
    entity: 'Donasi',
    publicScope: 'Nama donatur atau Hamba Allah, nominal, pesan dukungan, dan tanggal setelah terverifikasi.',
    protectedScope: 'Email serta WhatsApp tamu, berkas bukti transfer terautentikasi, dan jejak admin pemeriksa.',
  },
  {
    entity: 'Relawan',
    publicScope: 'Nama pendaftar, tanggal bergabung, dan status pendaftaran pada direktori kegiatan.',
    protectedScope: 'Nomor WhatsApp dan alasan pendaftaran (hanya dapat dibaca pendaftar dan admin).',
  },
  {
    entity: 'Integritas saldo',
    publicScope: 'Angka terkumpul dan statistik beranda diturunkan langsung dari SUM donasi berstatus berhasil.',
    protectedScope: 'Transaksi serializable dengan coba-ulang konflik serta larangan hapus kampanye berdonasi.',
  },
];

export default function About() {
  const { user } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="container py-12 sm:py-16 lg:py-20">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-ink sm:text-5xl">
                Kepercayaan dibangun lewat proses yang dapat ditinjau.
              </h1>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <p className="max-w-[58ch] text-base leading-relaxed text-ink-secondary sm:text-lg">
                <span translate="no">CareConnect</span> menghubungkan donatur, relawan, dan penggalang dana melalui
                verifikasi manual, pemisahan batas data publik, serta perhitungan saldo yang dapat ditelusuri di server.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button asChild variant="primary" size="md">
                  <Link to="/projects">
                    <span>Jelajahi Kegiatan</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                {!user && (
                  <Button asChild variant="outline" size="md">
                    <Link to="/login">Coba Akun Demo</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <section
        id="alur-verifikasi"
        className="scroll-mt-20 border-b border-border bg-surface py-14 sm:py-16 lg:py-20"
        aria-labelledby="process-heading"
      >
        <div className="container">
          <div className="max-w-[65ch]">
            <h2
              id="process-heading"
              className="font-display text-2xl font-extrabold tracking-[-0.025em] text-ink sm:text-3xl"
            >
              Alur audit empat tahap sebelum dana tercatat.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-ink-secondary">
              Kepercayaan tidak diperlakukan sebagai slogan. Setiap kampanye dan kontribusi melewati transisi status
              eksplisit di server sebelum muncul sebagai angka publik.
            </p>
          </div>

          <ol className="mt-10 grid border-t border-l border-border md:grid-cols-2 lg:grid-cols-4">
            {AUDIT_STAGES.map((item) => (
              <li
                key={item.stage}
                className="flex flex-col justify-between gap-6 border-r border-b border-border bg-surface p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">{item.stage}</span>
                    <div className="inline-flex items-center gap-1.5">
                      <Badge variant={item.from.variant}>{item.from.label}</Badge>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <Badge variant={item.to.variant}>{item.to.label}</Badge>
                    </div>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-bold tracking-[-0.02em] text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-14 sm:py-16 lg:py-20" aria-labelledby="boundaries-heading">
        <div className="container">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:sticky lg:top-24 lg:col-span-4">
              <h2
                id="boundaries-heading"
                className="font-display text-2xl font-extrabold leading-tight tracking-[-0.025em] text-ink sm:text-3xl"
              >
                Batas data publik dan privasi.
              </h2>
              <p className="mt-3 max-w-[42ch] text-base leading-relaxed text-ink-secondary">
                Setiap kueri publik memilih kolom secara eksplisit agar transparansi tetap berjalan tanpa membocorkan
                kontak pribadi atau berkas bukti transfer.
              </p>
            </div>

            <div className="min-w-0 lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                <div className="hidden grid-cols-12 gap-4 border-b border-border bg-canvas/70 px-6 py-3 text-xs font-semibold text-ink-muted md:grid">
                  <span className="col-span-3">Entitas</span>
                  <span className="col-span-4">Terbuka Publik</span>
                  <span className="col-span-5">Terproteksi Admin / Pemilik</span>
                </div>

                <dl className="divide-y divide-border">
                  {DATA_BOUNDARIES.map((row) => (
                    <div key={row.entity} className="grid gap-3 px-5 py-5 sm:px-6 md:grid-cols-12 md:gap-4">
                      <dt className="font-display text-base font-bold text-ink md:col-span-3">{row.entity}</dt>
                      <dd className="space-y-1 text-sm leading-relaxed text-ink-secondary md:col-span-4">
                        <span className="block text-xs font-semibold text-verified-ink md:hidden">Terbuka Publik</span>
                        <span>{row.publicScope}</span>
                      </dd>
                      <dd className="space-y-1 text-sm leading-relaxed text-ink-secondary md:col-span-5">
                        <span className="block text-xs font-semibold text-ink-muted md:hidden">
                          Terproteksi Admin / Pemilik
                        </span>
                        <span>{row.protectedScope}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-12 sm:py-16" aria-labelledby="demo-scope-heading">
        <div className="container">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2
                id="demo-scope-heading"
                className="font-display text-2xl font-extrabold leading-tight tracking-[-0.025em] text-ink sm:text-3xl"
              >
                Ruang lingkup demo portofolio lokal.
              </h2>
              <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-ink-secondary">
                <span translate="no">CareConnect</span> adalah proyek rekayasa perangkat lunak full-stack dengan data
                contoh dan rekening bank simulasi. Aplikasi ini mendemonstrasikan alur autentikasi, otorisasi peran,
                verifikasi bukti transfer, dan rekalkulasi saldo secara nyata, bukan layanan penggalangan dana yang
                menerima transaksi uang sungguhan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
              {!user && (
                <Button asChild variant="beaconBright" size="lg" className="focus-visible:outline-sea">
                  <Link to="/login">
                    <span>Coba Akun Demo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <Button asChild variant={user ? 'primary' : 'outline'} size="lg">
                <Link to="/projects">Jelajahi Kegiatan</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
