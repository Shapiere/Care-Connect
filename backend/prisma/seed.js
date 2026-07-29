import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { buildReference, clearGeneratedImages, generateProjectImage, generateProofImage } from './seed-images.js';

const prisma = new PrismaClient();

/**
 * Seed data demo CareConnect.
 *
 * Prinsip: `current_donation` TIDAK ditulis manual. Nilainya dihitung ulang dari
 * donasi berstatus success di akhir, persis seperti yang dilakukan aplikasi —
 * sehingga data demo selalu konsisten dengan aturan bisnisnya.
 *
 * Gambar project dan bukti transfer dibuat on the fly (lihat seed-images.js) agar
 * demo tidak bergantung pada aset binary yang di-commit ke repo.
 */

const USER = {
  admin: '11111111-1111-4111-8111-111111111111',
  budi: '22222222-2222-4222-8222-222222222222',
  siti: '33333333-3333-4333-8333-333333333333',
};

const PROJECT = {
  banjir: 'a1000000-0000-4000-8000-000000000001',
  beasiswa: 'a1000000-0000-4000-8000-000000000002',
  air: 'a1000000-0000-4000-8000-000000000003',
  gempa: 'a1000000-0000-4000-8000-000000000004',
  panti: 'a1000000-0000-4000-8000-000000000005',
  pohon: 'a1000000-0000-4000-8000-000000000006',
  jantung: 'a1000000-0000-4000-8000-000000000007',
  guru: 'a1000000-0000-4000-8000-000000000008',
};

/** Tanggal relatif terhadap hari ini agar deadline demo tidak pernah basi. */
const daysFromNow = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
};

/** Waktu pada struk dihitung mundur dari sekarang supaya bukti transfer selalu terlihat baru. */
const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000);

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed menghapus seluruh data dan tidak boleh dijalankan di production.');
  }

  console.log('Menyiapkan data demo CareConnect...');

  // Urutan penghapusan mengikuti arah foreign key.
  await prisma.notification.deleteMany();
  await prisma.donation.deleteMany();
  await prisma.volunteer.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  // Baris di database sudah hilang, jadi file gambarnya juga harus ikut dibuang.
  const removed = await clearGeneratedImages();
  if (removed) console.log(`  ${removed} gambar seed lama dihapus dari folder upload`);

  const [adminPassword, userPassword] = await Promise.all([bcrypt.hash('admin123', 12), bcrypt.hash('user1234', 12)]);

  await prisma.user.createMany({
    data: [
      {
        id: USER.admin,
        name: 'Admin CareConnect',
        email: 'admin@careconnect.id',
        password: adminPassword,
        role: 'admin',
      },
      { id: USER.budi, name: 'Budi Santoso', email: 'budi@example.com', password: userPassword, role: 'user' },
      { id: USER.siti, name: 'Siti Rahayu', email: 'siti@example.com', password: userPassword, role: 'user' },
    ],
  });
  console.log('  3 user dibuat (1 admin, 2 user)');

  const projectSeeds = [
    {
      id: PROJECT.banjir,
      title: 'Bantu Korban Banjir Garut',
      description:
        'Pengumpulan dana untuk membantu korban bencana banjir di Garut. Dana digunakan untuk kebutuhan pokok, air bersih, dan perbaikan rumah warga terdampak.',
      category: 'BENCANA_ALAM',
      target_donation: 50_000_000,
      deadline: daysFromNow(120),
      owner_id: USER.admin,
      status: 'approved',
    },
    {
      id: PROJECT.beasiswa,
      title: 'Beasiswa Anak Yatim Sulawesi',
      description:
        'Program beasiswa pendidikan untuk 50 anak yatim di Sulawesi Tengah agar dapat melanjutkan sekolah hingga SMA.',
      category: 'PENDIDIKAN',
      target_donation: 75_000_000,
      deadline: daysFromNow(95),
      owner_id: USER.admin,
      status: 'approved',
    },
    {
      id: PROJECT.air,
      title: 'Air Bersih Desa Terpencil NTT',
      description:
        'Pembangunan sumur bor dan instalasi pipa air bersih untuk 3 desa terpencil di NTT yang selama ini kesulitan mendapatkan air layak minum.',
      category: 'INFRASTRUKTUR',
      target_donation: 95_000_000,
      deadline: daysFromNow(75),
      owner_id: USER.admin,
      status: 'approved',
    },
    {
      id: PROJECT.gempa,
      title: 'Tanggap Darurat Gempa Sumbar',
      description:
        'Bantuan tenda darurat, selimut, dan obat-obatan untuk ribuan pengungsi terdampak gempa bumi di Sumatera Barat.',
      category: 'BENCANA_ALAM',
      target_donation: 120_000_000,
      deadline: daysFromNow(60),
      owner_id: USER.admin,
      status: 'approved',
    },
    {
      id: PROJECT.panti,
      title: 'Renovasi Panti Asuhan Kasih',
      description:
        'Atap panti asuhan bocor dan bangunannya sudah sangat tua. Mari bantu renovasi agar 40 anak panti bisa tidur dengan nyaman.',
      category: 'PANTI_ASUHAN',
      target_donation: 35_000_000,
      deadline: daysFromNow(45),
      owner_id: USER.budi,
      status: 'approved',
    },
    {
      id: PROJECT.pohon,
      title: 'Tanam 10.000 Pohon di Kalimantan',
      description:
        'Aksi penghijauan kembali kawasan hutan yang terbakar untuk mengembalikan habitat satwa liar dan menahan laju pemanasan global.',
      category: 'LINGKUNGAN',
      target_donation: 25_000_000,
      deadline: daysFromNow(150),
      owner_id: USER.siti,
      status: 'approved',
    },
    {
      id: PROJECT.jantung,
      title: 'Bantu Adik Rara Operasi Jantung',
      description:
        'Adik Rara (4 tahun) menderita kelainan jantung bawaan dan membutuhkan biaya operasi yang tidak sepenuhnya ditanggung BPJS.',
      category: 'KESEHATAN',
      target_donation: 85_000_000,
      deadline: daysFromNow(30),
      owner_id: USER.budi,
      status: 'approved',
    },
    {
      // Sengaja dibiarkan pending agar alur review admin bisa didemokan.
      id: PROJECT.guru,
      title: 'Apresiasi Pahlawan Tanpa Tanda Jasa',
      description:
        'Pemberian sembako dan dana apresiasi untuk 100 guru honorer di pelosok desa yang mengabdi dengan gaji seadanya.',
      category: 'SOSIAL',
      target_donation: 40_000_000,
      deadline: daysFromNow(110),
      owner_id: USER.siti,
      status: 'pending',
    },
  ];

  const projectRows = await Promise.all(
    projectSeeds.map(async (project) => ({ ...project, image_url: await generateProjectImage(project) })),
  );
  await prisma.project.createMany({ data: projectRows });
  console.log(`  ${projectRows.length} project dibuat (7 approved, 1 menunggu review), semuanya dengan gambar sampul`);

  const verified = { verified_at: new Date(), verified_by_id: USER.admin };
  const titleOf = Object.fromEntries(projectSeeds.map(({ id, title }) => [id, title]));

  /**
   * Properti `proof` bukan kolom database — penandanya saja. Donasi yang memilikinya
   * mendapat struk hasil generate, sengaja dipilih campuran user terdaftar dan tamu
   * supaya aturan akses ProofViewer (admin / pemilik / orang lain) bisa ditunjukkan.
   */
  const donationSeeds = [
    {
      project_id: PROJECT.banjir,
      user_id: USER.budi,
      amount: 5_000_000,
      status: 'success',
      message: 'Semoga cepat pulih.',
      ...verified,
      proof: { donor: 'Budi Santoso', hoursAgo: 30 },
    },
    { project_id: PROJECT.banjir, user_id: USER.siti, amount: 7_500_000, status: 'success', ...verified },
    {
      project_id: PROJECT.beasiswa,
      user_id: USER.siti,
      amount: 37_500_000,
      status: 'success',
      message: 'Untuk masa depan anak-anak.',
      ...verified,
      proof: { donor: 'Siti Rahayu', hoursAgo: 27 },
    },
    { project_id: PROJECT.air, user_id: USER.budi, amount: 80_000_000, status: 'success', ...verified },
    { project_id: PROJECT.gempa, user_id: USER.siti, amount: 90_000_000, status: 'success', ...verified },
    { project_id: PROJECT.panti, user_id: USER.siti, amount: 15_000_000, status: 'success', ...verified },
    { project_id: PROJECT.pohon, user_id: USER.budi, amount: 5_000_000, status: 'success', ...verified },
    {
      project_id: PROJECT.jantung,
      user_id: USER.siti,
      amount: 85_000_000,
      status: 'success',
      message: 'Semoga operasinya lancar!',
      ...verified,
    },

    // Donasi tamu terverifikasi — buktinya hanya boleh dibuka admin karena tidak punya pemilik akun.
    {
      project_id: PROJECT.banjir,
      amount: 250_000,
      status: 'success',
      guest_name: 'Hamba Allah',
      guest_email: 'tamu@example.com',
      guest_phone: '081200000000',
      message: 'Sedikit dari saya.',
      ...verified,
      proof: { donor: 'Hamba Allah', hoursAgo: 20 },
    },

    // Menunggu verifikasi — siap di-approve saat demo panel admin.
    {
      project_id: PROJECT.banjir,
      user_id: USER.budi,
      amount: 150_000,
      status: 'pending',
      proof: { donor: 'Budi Santoso', hoursAgo: 5 },
    },
    {
      project_id: PROJECT.beasiswa,
      user_id: USER.siti,
      amount: 500_000,
      status: 'pending',
      proof: { donor: 'Siti Rahayu', hoursAgo: 2 },
    },
    { project_id: PROJECT.air, user_id: USER.budi, amount: 200_000, status: 'pending' },
  ];

  const donations = await Promise.all(
    donationSeeds.map(async ({ proof, ...donation }) => {
      if (!proof) return donation;

      const paidAt = hoursAgo(proof.hoursAgo);
      const proof_image = await generateProofImage({
        amount: donation.amount,
        donorName: proof.donor,
        projectTitle: titleOf[donation.project_id],
        reference: buildReference(paidAt),
        paidAt,
      });
      return { ...donation, proof_image };
    }),
  );
  await prisma.donation.createMany({ data: donations });

  await prisma.volunteer.createMany({
    data: [
      {
        user_id: USER.budi,
        project_id: PROJECT.banjir,
        phone: '081234567890',
        reason: 'Saya tinggal di Garut dan ingin membantu langsung di lapangan.',
        status: 'accepted',
      },
      {
        user_id: USER.siti,
        project_id: PROJECT.air,
        phone: '081298765432',
        reason: 'Punya pengalaman 2 tahun di proyek sanitasi desa.',
        status: 'pending',
      },
      {
        user_id: USER.budi,
        project_id: PROJECT.pohon,
        phone: '081234567890',
        reason: 'Ingin ikut aksi penghijauan bersama komunitas kampus.',
        status: 'pending',
      },
    ],
  });

  // Hitung ulang total dana dari donasi yang terverifikasi.
  const projects = await prisma.project.findMany({ select: { id: true } });
  for (const { id } of projects) {
    const { _sum } = await prisma.donation.aggregate({
      where: { project_id: id, status: 'success' },
      _sum: { amount: true },
    });
    await prisma.project.update({ where: { id }, data: { current_donation: _sum.amount ?? 0 } });
  }

  const counts = await Promise.all([prisma.donation.count(), prisma.volunteer.count()]);
  const withProof = donations.filter((d) => d.proof_image).length;
  console.log(`  ${counts[0]} donasi (${withProof} dengan bukti transfer) & ${counts[1]} pendaftaran relawan dibuat`);

  console.log('\nSelesai. Akun demo:');
  console.log('  Admin  -> admin@careconnect.id / admin123');
  console.log('  User 1 -> budi@example.com     / user1234');
  console.log('  User 2 -> siti@example.com     / user1234');
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
