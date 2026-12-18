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
 * Gambar sampul kampanye dimuat dari aset dokumenter offline (`prisma/seed-assets`)
 * dan bukti transfer digenerate via sharp (lihat `seed-images.js`) agar seed
 * deterministik tanpa ketergantungan internet.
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

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** Tanggal relatif terhadap hari ini agar deadline demo tidak pernah basi. */
const daysFromNow = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
};

/** Waktu relatif mundur dalam jam dari sekarang untuk kronologi demo yang realistis. */
const hoursAgo = (hours, extraMinutes = 0) => new Date(Date.now() - hours * HOUR_MS - extraMinutes * MINUTE_MS);

/** Waktu relatif mundur dalam hari (plus offset jam/menit opsional agar tidak seragam). */
const daysAgo = (days, extraHours = 0, extraMinutes = 0) => hoursAgo(days * 24 + extraHours, extraMinutes);

/** Tambah offset menit setelah sebuah timestamp (mis. jarak verifikasi admin setelah donasi). */
const minutesAfter = (date, minutes) => new Date(date.getTime() + minutes * MINUTE_MS);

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
        created_at: daysAgo(90, 2),
      },
      {
        id: USER.budi,
        name: 'Budi Santoso',
        email: 'budi@example.com',
        password: userPassword,
        role: 'user',
        created_at: daysAgo(45, 5),
      },
      {
        id: USER.siti,
        name: 'Siti Rahayu',
        email: 'siti@example.com',
        password: userPassword,
        role: 'user',
        created_at: daysAgo(38, 3),
      },
    ],
  });
  console.log('  3 user dibuat (1 admin, 2 user)');

  const projectSeeds = [
    {
      id: PROJECT.banjir,
      title: 'Bantu Korban Banjir Garut',
      description:
        'Luapan sungai di sejumlah desa lereng selatan Garut, Jawa Barat, merendam permukiman warga dan memutus akses air layak minum bagi lebih dari 180 kepala keluarga. Relawan lokal bersama warga sekitar telah membuka posko logistik sementara untuk membantu keluarga yang mengungsi serta lansia yang rumahnya rusak diterjang lumpur.\n\nDana yang terkumpul dialokasikan secara bertahap untuk paket pangan pokok, distribusi galon air bersih dan filter darurat, perlengkapan tidur kering, serta bantuan material perbaikan dinding dan atap rumah warga terdampak.',
      category: 'BENCANA_ALAM',
      target_donation: 50_000_000,
      deadline: daysFromNow(120),
      owner_id: USER.admin,
      status: 'approved',
      created_at: daysAgo(4, 2, 15),
    },
    {
      id: PROJECT.beasiswa,
      title: 'Beasiswa Anak Yatim Sulawesi',
      description:
        'Sebanyak 50 anak yatim usia SD hingga SMA di beberapa kecamatan pedesaan Sulawesi Tengah menghadapi risiko putus sekolah akibat keterbatasan biaya seragam, buku pelajaran, dan transportasi harian menuju sekolah terdekat. Banyak dari mereka tetap bersemangat belajar bersama di ruang kelas sederhana meski fasilitas penunjang sangat terbatas.\n\nSeluruh dana terverifikasi disalurkan untuk biaya pendidikan selama dua semester, paket seragam dan sepatu sekolah, buku tulis serta modul belajar, dan pendampingan belajar rutin bersama tenaga pengajar setempat.',
      category: 'PENDIDIKAN',
      target_donation: 75_000_000,
      deadline: daysFromNow(95),
      owner_id: USER.admin,
      status: 'approved',
      created_at: daysAgo(7, 4, 40),
    },
    {
      id: PROJECT.air,
      title: 'Air Bersih Desa Terpencil NTT',
      description:
        'Tiga desa di perbukitan kering Nusa Tenggara Timur selama musim kemarau harus menempuh perjalanan berjam-jam demi membawa pulang beberapa jeriken air dari sumber mata air lembah. Keterbatasan air bersih membuat aktivitas rumah tangga, kebersihan anak-anak, dan layanan posyandu desa sering terhambat.\n\nMelalui gotong royong warga dan relawan teknis, dana kegiatan digunakan untuk pengeboran sumur dalam, pemasangan pompa bertenaga surya, tandon penampungan utama, serta jaringan pipa dan keran komunal yang dapat diakses langsung oleh 240 keluarga.',
      category: 'INFRASTRUKTUR',
      target_donation: 95_000_000,
      deadline: daysFromNow(75),
      owner_id: USER.admin,
      status: 'approved',
      created_at: daysAgo(11, 3, 10),
    },
    {
      id: PROJECT.gempa,
      title: 'Tanggap Darurat Gempa Sumbar',
      description:
        'Guncangan gempa bumi di wilayah perbukitan Sumatera Barat menyebabkan ratusan rumah warga retak hingga roboh sehingga ribuan penduduk terpaksa bermalam di area terbuka dekat ladang dan balai nagari. Cuaca malam yang dingin serta hujan berkala membuat anak-anak dan lansia sangat rentan mengalami gangguan kesehatan.\n\nDana tanggap darurat difokuskan pada pengadaan tenda keluarga tahan hujan, matras dan selimut hangat, obat-obatan dasar serta layanan pemeriksaan kesehatan keliling, dan suplai makanan siap saji selama masa transisi pemulihan.',
      category: 'BENCANA_ALAM',
      target_donation: 120_000_000,
      deadline: daysFromNow(60),
      owner_id: USER.admin,
      status: 'approved',
      created_at: daysAgo(14, 5, 25),
    },
    {
      id: PROJECT.panti,
      title: 'Renovasi Panti Asuhan Kasih',
      description:
        'Bangunan Panti Asuhan Kasih yang menjadi rumah bagi 40 anak asuh kini mengalami kebocoran atap parah di ruang tidur serta rangka kayu yang mulai lapuk dimakan usia. Setiap kali hujan deras turun pada malam hari, pengurus dan anak-anak terpaksa memindahkan kasur ke sudut ruangan yang tersisa agar tetap kering.\n\nDana renovasi akan dipakai untuk mengganti rangka kuda-kuda kayu dan genteng yang rusak, memperbaiki plafon serta instalasi listrik yang aman, pengecatan ulang ruang belajar, dan penyediaan lemari penyimpanan yang layak bagi anak-anak.',
      category: 'PANTI_ASUHAN',
      target_donation: 35_000_000,
      deadline: daysFromNow(45),
      owner_id: USER.budi,
      status: 'approved',
      created_at: daysAgo(16, 2, 50),
    },
    {
      id: PROJECT.pohon,
      title: 'Tanam 10.000 Pohon di Kalimantan',
      description:
        'Ribuan hektare lahan perbukitan di tepi kawasan penyangga hutan Kalimantan masih gersang akibat kebakaran lahan berulang dalam beberapa tahun terakhir. Hilangnya tutupan pohon mempercepat erosi tanah saat musim hujan, menurunkan kualitas air sungai desa, dan mempersempit koridor hidup satwa endemik.\n\nAksi ini menggerakkan relawan muda dan kelompok tani hutan setempat untuk menanam 10.000 bibit pohon lokal seperti ulin, meranti, dan buah hutan. Dana mencakup pembibitan, logistik tanam, pupuk organik, serta perawatan bibit selama tahun pertama.',
      category: 'LINGKUNGAN',
      target_donation: 25_000_000,
      deadline: daysFromNow(150),
      owner_id: USER.siti,
      status: 'approved',
      created_at: daysAgo(18, 6, 5),
    },
    {
      id: PROJECT.jantung,
      title: 'Bantu Adik Rara Operasi Jantung',
      description:
        'Adik Rara (4 tahun) didiagnosis mengalami kelainan jantung bawaan sejak balita sehingga kerap mengalami sesak napas dan mudah lelah saat beraktivitas ringan. Dokter spesialis jantung anak merekomendasikan tindakan korektif segera di rumah sakit rujukan agar tumbuh kembangnya dapat kembali normal.\n\nSebagian biaya tindakan belum sepenuhnya tercakup jaminan kesehatan, termasuk obat penunjang pascaoperasi, kontrol rutin ke rumah sakit rujukan, serta akomodasi sederhana bagi keluarga selama masa perawatan dan pemulihan Adik Rara.',
      category: 'KESEHATAN',
      target_donation: 85_000_000,
      deadline: daysFromNow(30),
      owner_id: USER.budi,
      status: 'approved',
      created_at: daysAgo(21, 4, 30),
    },
    {
      // Sengaja dibiarkan pending agar alur review admin bisa didemokan.
      id: PROJECT.guru,
      title: 'Apresiasi Pahlawan Tanpa Tanda Jasa',
      description:
        'Di sejumlah sekolah pelosok desa, ratusan guru honorer tetap hadir mengajar setiap pagi dengan dedikasi tinggi meski menerima honor bulanan yang jauh dari mencukupi kebutuhan keluarga. Sebagian dari mereka harus menempuh jalan tanah berkilo-kilometer setiap hari demi memastikan anak-anak desa tetap mendapat hak pendidikan dasar.\n\nProgram apresiasi sosial ini menghimpun dana untuk menyalurkan paket sembako bulanan, santunan tunai langsung tanpa potongan, serta bantuan perlengkapan mengajar sederhana bagi 100 guru honorer yang telah terverifikasi di lapangan.',
      category: 'SOSIAL',
      target_donation: 40_000_000,
      deadline: daysFromNow(110),
      owner_id: USER.siti,
      status: 'pending',
      created_at: hoursAgo(36, 20),
    },
  ];

  const projectRows = await Promise.all(
    projectSeeds.map(async (project) => ({ ...project, image_url: await generateProjectImage(project) })),
  );
  await prisma.project.createMany({ data: projectRows });
  console.log(`  ${projectRows.length} project dibuat (7 approved, 1 menunggu review), semuanya dengan gambar sampul`);

  const verifiedAfter = (createdAt, minutes) => ({
    created_at: createdAt,
    verified_at: minutesAfter(createdAt, minutes),
    verified_by_id: USER.admin,
  });
  const titleOf = Object.fromEntries(projectSeeds.map(({ id, title }) => [id, title]));

  const budiAirCreated = daysAgo(7, 4, 15);
  const sitiBeasiswaCreated = daysAgo(5, 3, 25);
  const budiBanjirCreated = daysAgo(2, 4, 10);
  const guestBanjirCreated = hoursAgo(22, 30);
  const budiPendingBanjirCreated = hoursAgo(5, 15);
  const sitiPendingBeasiswaCreated = hoursAgo(2, 10);

  /**
   * Properti `proof` bukan kolom database — penandanya saja. Donasi yang memilikinya
   * mendapat struk hasil generate dengan stempel waktu yang persis sama dengan
   * `created_at`, sengaja dipilih campuran user terdaftar dan tamu supaya aturan
   * akses ProofViewer (admin / pemilik / orang lain) bisa ditunjukkan.
   */
  const donationSeeds = [
    {
      project_id: PROJECT.jantung,
      user_id: USER.siti,
      amount: 85_000_000,
      status: 'success',
      message: 'Semoga operasinya lancar!',
      ...verifiedAfter(daysAgo(14, 5, 20), 115),
    },
    {
      project_id: PROJECT.pohon,
      user_id: USER.budi,
      amount: 5_000_000,
      status: 'success',
      ...verifiedAfter(daysAgo(12, 3, 45), 95),
    },
    {
      project_id: PROJECT.panti,
      user_id: USER.siti,
      amount: 15_000_000,
      status: 'success',
      ...verifiedAfter(daysAgo(11, 2, 10), 135),
    },
    {
      project_id: PROJECT.gempa,
      user_id: USER.siti,
      amount: 90_000_000,
      status: 'success',
      ...verifiedAfter(daysAgo(9, 6, 30), 85),
    },
    {
      project_id: PROJECT.air,
      user_id: USER.budi,
      amount: 80_000_000,
      status: 'success',
      ...verifiedAfter(budiAirCreated, 160),
    },
    {
      project_id: PROJECT.beasiswa,
      user_id: USER.siti,
      amount: 37_500_000,
      status: 'success',
      message: 'Untuk masa depan anak-anak.',
      ...verifiedAfter(sitiBeasiswaCreated, 110),
      proof: { donor: 'Siti Rahayu' },
    },
    {
      project_id: PROJECT.banjir,
      user_id: USER.siti,
      amount: 7_500_000,
      status: 'success',
      ...verifiedAfter(daysAgo(3, 5, 5), 75),
    },
    {
      project_id: PROJECT.banjir,
      user_id: USER.budi,
      amount: 5_000_000,
      status: 'success',
      message: 'Semoga cepat pulih.',
      ...verifiedAfter(budiBanjirCreated, 125),
      proof: { donor: 'Budi Santoso' },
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
      ...verifiedAfter(guestBanjirCreated, 90),
      proof: { donor: 'Hamba Allah' },
    },

    // Menunggu verifikasi — siap di-approve saat demo panel admin.
    {
      project_id: PROJECT.air,
      user_id: USER.budi,
      amount: 200_000,
      status: 'pending',
      created_at: hoursAgo(14, 40),
    },
    {
      project_id: PROJECT.banjir,
      user_id: USER.budi,
      amount: 150_000,
      status: 'pending',
      created_at: budiPendingBanjirCreated,
      proof: { donor: 'Budi Santoso' },
    },
    {
      project_id: PROJECT.beasiswa,
      user_id: USER.siti,
      amount: 500_000,
      status: 'pending',
      created_at: sitiPendingBeasiswaCreated,
      proof: { donor: 'Siti Rahayu' },
    },
  ];

  const donations = await Promise.all(
    donationSeeds.map(async ({ proof, ...donation }) => {
      if (!proof) return donation;

      const paidAt = donation.created_at;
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

  const budiVolJoined = daysAgo(3, 2, 20);
  await prisma.volunteer.createMany({
    data: [
      {
        user_id: USER.budi,
        project_id: PROJECT.banjir,
        phone: '081234567890',
        reason: 'Saya tinggal di Garut dan ingin membantu langsung di lapangan.',
        status: 'accepted',
        joined_at: budiVolJoined,
      },
      {
        user_id: USER.siti,
        project_id: PROJECT.air,
        phone: '081298765432',
        reason: 'Punya pengalaman 2 tahun di proyek sanitasi desa.',
        status: 'pending',
        joined_at: daysAgo(2, 5, 35),
      },
      {
        user_id: USER.budi,
        project_id: PROJECT.pohon,
        phone: '081234567890',
        reason: 'Ingin ikut aksi penghijauan bersama komunitas kampus.',
        status: 'pending',
        joined_at: hoursAgo(9, 10),
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        user_id: USER.budi,
        title: 'Donasi Terverifikasi',
        message: 'Donasi sebesar Rp 80.000.000 untuk "Air Bersih Desa Terpencil NTT" telah diverifikasi admin.',
        type: 'donation',
        is_read: true,
        created_at: minutesAfter(budiAirCreated, 160),
      },
      {
        user_id: USER.siti,
        title: 'Donasi Terverifikasi',
        message: 'Donasi sebesar Rp 37.500.000 untuk "Beasiswa Anak Yatim Sulawesi" telah diverifikasi admin.',
        type: 'donation',
        is_read: true,
        created_at: minutesAfter(sitiBeasiswaCreated, 110),
      },
      {
        user_id: USER.budi,
        title: 'Pendaftaran Relawan Diterima',
        message: 'Kamu diterima sebagai relawan pada kegiatan "Bantu Korban Banjir Garut".',
        type: 'volunteer',
        is_read: true,
        created_at: minutesAfter(budiVolJoined, 180),
      },
      {
        user_id: USER.budi,
        title: 'Donasi Terverifikasi',
        message:
          'Donasi sebesar Rp 5.000.000 untuk "Bantu Korban Banjir Garut" telah diverifikasi dan masuk ke saldo kegiatan.',
        type: 'donation',
        is_read: false,
        created_at: minutesAfter(budiBanjirCreated, 125),
      },
      {
        user_id: USER.siti,
        title: 'Galang Dana Menunggu Persetujuan',
        message: 'Pengajuan "Apresiasi Pahlawan Tanpa Tanda Jasa" berhasil dibuat dan sedang ditinjau admin.',
        type: 'project',
        is_read: false,
        created_at: hoursAgo(36, 20),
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

  const counts = await Promise.all([prisma.donation.count(), prisma.volunteer.count(), prisma.notification.count()]);
  const withProof = donations.filter((d) => d.proof_image).length;
  console.log(
    `  ${counts[0]} donasi (${withProof} dengan bukti transfer), ${counts[1]} pendaftaran relawan, & ${counts[2]} notifikasi dibuat`,
  );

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
