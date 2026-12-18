import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { ATLAS_VIEWBOX, INDONESIA_PROVINCES } from '../lib/indonesiaGeo';

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100dvh-16rem)] items-center justify-center bg-canvas py-16 sm:py-24">
      <div className="container max-w-2xl text-center">
        <div className="relative mx-auto max-w-xl" aria-hidden="true">
          <svg viewBox={`0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`} className="aspect-[1000/390] w-full">
            <g fill="#dce7e6" stroke="#9eb6ba" strokeWidth="1.2" strokeLinejoin="round">
              {INDONESIA_PROVINCES.map((d, index) => (
                <path key={`nf-map-${index}`} d={d} />
              ))}
            </g>

            <g stroke="#b45309" strokeWidth="1.25" strokeDasharray="4 4" opacity="0.75">
              <line x1="500" y1="24" x2="500" y2="366" />
              <line x1="120" y1="195" x2="880" y2="195" />
            </g>
            <circle cx="500" cy="195" r="14" fill="none" stroke="#b45309" strokeWidth="1.5" />
            <circle cx="500" cy="195" r="4" fill="#b45309" />
          </svg>

          <p className="mt-2 font-mono text-xs font-medium text-ink-muted tabular-nums">0.00°LU, 0.00°BT</p>
        </div>

        <p
          aria-hidden="true"
          className="mt-6 font-display text-6xl font-extrabold leading-none tracking-[-0.04em] text-sea tabular-nums sm:text-7xl"
        >
          404
        </p>

        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.025em] text-ink sm:text-3xl">
          Koordinat tidak ditemukan di Atlas.
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-secondary sm:text-base">
          Alamat yang kamu buka mungkin sudah dipindahkan atau tidak tersedia. Kembali ke peta Nusantara atau telusuri
          kegiatan sosial yang sedang aktif.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild variant="primary" size="md">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="md">
            <Link to="/projects">
              <span>Jelajahi Kegiatan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
