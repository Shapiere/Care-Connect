import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/**
 * Saat `VITE_API_URL` kosong, `src/lib/api.js` memakai path relatif (`/api/...`)
 * yang diteruskan ke backend melalui proxy dev agar lalu lintas tetap satu origin.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.DEV_API_PROXY_TARGET || 'http://localhost:5000';

  return {
    plugins: [tailwindcss(), react()],
    server: {
      proxy: {
        '/api': { target, changeOrigin: true },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (!normalized.includes('/node_modules/')) return undefined;
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/react-router') ||
              normalized.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (
              normalized.includes('/node_modules/motion/') ||
              normalized.includes('/node_modules/motion-dom/') ||
              normalized.includes('/node_modules/motion-utils/') ||
              normalized.includes('/node_modules/framer-motion/')
            ) {
              return 'vendor-motion';
            }
            if (normalized.includes('/node_modules/@radix-ui/')) {
              return 'vendor-radix';
            }
            if (normalized.includes('/node_modules/@tanstack/')) {
              return 'vendor-query';
            }
            if (normalized.includes('/node_modules/lucide-react/') || normalized.includes('/node_modules/sonner/')) {
              return 'vendor-ui';
            }
            return undefined;
          },
        },
      },
    },
  };
});
