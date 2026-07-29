import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup.js'],
    restoreMocks: true,
    // Test berjalan tanpa database: Prisma client di-mock (lihat tests/setup.js),
    // sehingga suite bisa jalan di CI tanpa layanan Postgres.
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/careconnect_test',
      JWT_SECRET: 'test-secret-yang-panjangnya-lebih-dari-32-karakter',
      CORS_ORIGINS: 'http://localhost:5173',
      // UPLOAD_DIR di-override per worker di tests/setup.js.
      UPLOAD_DIR: 'tests/.tmp-uploads',
    },
  },
});
