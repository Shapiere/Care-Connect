import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/**
 * Saat `VITE_API_URL` dikosongkan, `src/lib/api.js` menyusun path relatif
 * (`/api/...`) dan dev server meneruskannya ke backend lewat proxy di bawah.
 *
 * Hasilnya seluruh lalu lintas dev menjadi satu origin, sehingga:
 *  - CORS tidak ikut campur di lingkungan pengembangan; kebijakan CORS tetap
 *    diuji di tempat yang benar-benar penting, yaitu produksi.
 *  - Gambar dari /api/files bukan lagi sumber lintas-origin, jadi tidak kena
 *    batasan canvas maupun alat tangkapan layar.
 *
 * Di produksi frontend dan API berada di domain berbeda, jadi `VITE_API_URL`
 * di sana diisi origin API sungguhan dan proxy ini tidak terpakai.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.DEV_API_PROXY_TARGET || 'http://localhost:5000';

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': { target, changeOrigin: true },
      },
    },
  };
});
