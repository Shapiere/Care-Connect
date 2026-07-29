import { vi } from 'vitest';

const MODELS = ['user', 'project', 'donation', 'volunteer', 'notification'];

const METHODS = [
  'findUnique',
  'findFirst',
  'findMany',
  'create',
  'createMany',
  'update',
  'updateMany',
  'delete',
  'deleteMany',
  'count',
  'aggregate',
  'upsert',
];

/**
 * Prisma client tiruan.
 *
 * Test suite sengaja tidak memerlukan database: yang diuji di sini adalah
 * aturan autorisasi, validasi, dan bentuk response — bukan Prisma. Efeknya
 * `npm test` bisa jalan di mesin mana pun dan di CI tanpa service Postgres.
 */
export const prismaMock = {};

for (const model of MODELS) {
  prismaMock[model] = Object.fromEntries(METHODS.map((method) => [method, vi.fn()]));
}

// Transaksi dijalankan langsung dengan mock yang sama sebagai client.
prismaMock.$transaction = vi.fn((arg) => (typeof arg === 'function' ? arg(prismaMock) : Promise.all(arg)));
prismaMock.$disconnect = vi.fn();

export const resetPrismaMock = () => {
  for (const model of MODELS) {
    for (const method of METHODS) prismaMock[model][method].mockReset();
  }
  prismaMock.$transaction.mockClear();
};

export default prismaMock;
