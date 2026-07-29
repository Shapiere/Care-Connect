import app from './src/app.js';
import env from './src/config/env.js';
import prisma from './src/config/prisma.js';
import { ensureUploadDir } from './src/services/fileStorage.js';

ensureUploadDir();

const server = app.listen(env.PORT, () => {
  console.log(`CareConnect API berjalan di http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = (signal) => {
  console.log(`\n${signal} diterima, menutup server...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
