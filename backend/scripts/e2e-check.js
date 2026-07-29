/**
 * Pemeriksaan ujung-ke-ujung terhadap database sungguhan.
 *
 * Berbeda dari tests/ yang memakai Prisma tiruan, skrip ini menembak API asli
 * di atas data hasil seed. Jalankan dengan `npm run test:e2e`.
 */
const { app } = await import('../src/app.js');
const server = app.listen(5188);
await new Promise((resolve, reject) => {
  const onError = (error) => reject(error);
  server.once('error', onError);
  server.once('listening', () => {
    server.off('error', onError);
    resolve();
  });
});
server.unref();
const B = 'http://127.0.0.1:5188/api';

let pass = 0;
let fail = 0;

const check = (label, cond, extra = '') => {
  if (cond) {
    pass++;
    console.log('  PASS  ' + label);
  } else {
    fail++;
    console.log('  FAIL  ' + label + (extra ? '  -> ' + extra : ''));
  }
};

const call = async (path, opts = {}) => {
  const r = await fetch(B + path, opts);
  let body = null;
  try {
    body = await r.json();
  } catch {
    body = null;
  }
  return { status: r.status, body };
};

const auth = (t) => ({ Authorization: 'Bearer ' + t });
const json = (t) => ({ 'Content-Type': 'application/json', ...(t ? auth(t) : {}) });
const rawStatus = async (p, h) => (await fetch(B + p, { headers: h || {} })).status;

// PNG 1x1 yang benar-benar bisa didecode: sejak upload di-encode ulang, tanda tangan saja tidak cukup.
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
    '0000000b4944415478da636000020000050001e9fadcd80000000049454e44ae426082',
  'hex',
);
const futureDate = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
console.log('\n== 0. Health check ==');
const health = await call('/health');
check('GET /health', health.status === 200 && health.body?.status === 'success');

console.log('\n== 1. Autentikasi & privilege escalation ==');
const esc = await call('/auth/register', {
  method: 'POST',
  headers: json(),
  body: JSON.stringify({ name: 'Penyusup Test', email: 'penyusup@test.com', password: 'rahasia123', role: 'admin' }),
});
check(
  'register mengabaikan role=admin',
  (esc.status === 201 && esc.body.data.role === 'user') || esc.status === 409,
  JSON.stringify(esc.body).slice(0, 120),
);

const adminLogin = await call('/auth/login', {
  method: 'POST',
  headers: json(),
  body: JSON.stringify({ email: 'admin@careconnect.id', password: 'admin123' }),
});
check('login admin', adminLogin.status === 200 && adminLogin.body.data.user.role === 'admin');
const ADMIN = adminLogin.body?.data?.token;

const userLogin = await call('/auth/login', {
  method: 'POST',
  headers: json(),
  body: JSON.stringify({ email: 'budi@example.com', password: 'user1234' }),
});
check('login user', userLogin.status === 200 && userLogin.body.data.user.role === 'user');
const USER = userLogin.body?.data?.token;

const intruder = await call('/auth/login', {
  method: 'POST',
  headers: json(),
  body: JSON.stringify({ email: 'penyusup@test.com', password: 'rahasia123' }),
});
const intruderRole = JSON.parse(Buffer.from(intruder.body.data.token.split('.')[1], 'base64')).role;
check('token penyusup berperan user', intruderRole === 'user', intruderRole);
const INTRUDER = intruder.body?.data?.token;

console.log('\n== 2. Data publik ==');
const stats = await call('/stats');
check(
  'GET /stats',
  stats.status === 200 && typeof stats.body.data.totalFunds === 'number',
  JSON.stringify(stats.body?.data),
);

const list = await call('/projects');
check('GET /projects hanya approved', list.status === 200 && list.body.data.every((p) => p.status === 'approved'));
check('meta paginasi ada', list.body.meta?.total === 7, JSON.stringify(list.body.meta));
const first = list.body.data[0];

const donors = await call('/donations/project?project_id=' + first.id);
const donorRaw = JSON.stringify(donors.body);
check(
  'daftar donatur tidak bocorkan PII',
  donors.status === 200 && !/guest_email|guest_phone|proof_image|user_id/.test(donorRaw),
  donorRaw.slice(0, 140),
);

const vols = await call('/volunteers?project_id=a1000000-0000-4000-8000-000000000001');
check(
  'daftar relawan tidak bocorkan phone/reason',
  vols.status === 200 && !/"phone"|"reason"/.test(JSON.stringify(vols.body)),
);

console.log('\n== 3. Project pending disembunyikan ==');
const PENDING = 'a1000000-0000-4000-8000-000000000008';
check('anonim -> 404', (await call('/projects/' + PENDING)).status === 404);
check('user lain -> 404', (await call('/projects/' + PENDING, { headers: auth(USER) })).status === 404);
check('admin -> 200', (await call('/projects/' + PENDING, { headers: auth(ADMIN) })).status === 200);

console.log('\n== 4. Otorisasi verifikasi donasi ==');
const allDon = await call('/admin/donations', { headers: auth(ADMIN) });
check('admin bisa lihat semua donasi', allDon.status === 200);
const pendingDon = allDon.body.data.find((d) => d.status === 'pending');
check('ada donasi pending untuk diuji', Boolean(pendingDon));

const oldRoute = await call('/donations/' + pendingDon.id + '/status', {
  method: 'PATCH',
  headers: json(USER),
  body: '{"status":"success"}',
});
check('endpoint lama /donations/:id/status sudah hilang', oldRoute.status === 404);

const byUser = await call('/admin/donations/' + pendingDon.id + '/status', {
  method: 'PATCH',
  headers: json(USER),
  body: '{"status":"success"}',
});
check('user biasa -> 403', byUser.status === 403);

const byIntruder = await call('/admin/donations/' + pendingDon.id + '/status', {
  method: 'PATCH',
  headers: json(INTRUDER),
  body: '{"status":"success"}',
});
check('akun yang minta role admin saat daftar -> 403', byIntruder.status === 403);

console.log('\n== 5. Sinkronisasi dana setelah verifikasi ==');
const before = (await call('/projects/' + pendingDon.project_id)).body.data.current_donation;
const approve = await call('/admin/donations/' + pendingDon.id + '/status', {
  method: 'PATCH',
  headers: json(ADMIN),
  body: '{"status":"success"}',
});
check('admin bisa verifikasi', approve.status === 200);

const after = (await call('/projects/' + pendingDon.project_id)).body.data.current_donation;
check(
  'current_donation bertambah persis sebesar donasi',
  Number(after) - Number(before) === Number(pendingDon.amount),
  before + ' -> ' + after + ' (donasi ' + pendingDon.amount + ')',
);

const verified = (await call('/admin/donations', { headers: auth(ADMIN) })).body.data.find(
  (d) => d.id === pendingDon.id,
);
check(
  'jejak audit tercatat',
  Boolean(verified.verified_by) && Boolean(verified.verified_at),
  JSON.stringify({ by: verified.verified_by?.name, at: verified.verified_at }),
);

console.log('\n== 6. Upload: verifikasi magic bytes ==');
const mkForm = (buf, name, type) => {
  const fd = new FormData();
  fd.append('project_id', first.id);
  fd.append('amount', '50000');
  fd.append('proof_image', new Blob([buf], { type }), name);
  return fd;
};

const evil = await call('/donations', {
  method: 'POST',
  headers: auth(USER),
  body: mkForm(Buffer.from('<html><script>alert(1)</script></html>'), 'evil.html', 'image/png'),
});
check('payload HTML ditolak walau Content-Type dipalsukan', evil.status === 400, JSON.stringify(evil.body));

const good = await call('/donations', {
  method: 'POST',
  headers: auth(USER),
  body: mkForm(PNG, 'evil.html', 'image/png'),
});
check('PNG asli diterima', good.status === 201, JSON.stringify(good.body).slice(0, 140));

console.log('\n== 7. Kontrol akses bukti transfer ==');
const withProof = (await call('/admin/donations', { headers: auth(ADMIN) })).body.data.find((d) => d.proof_image);
check(
  'nama file jadi UUID .png, bukan .html',
  /^[0-9a-f-]{36}\.png$/.test(withProof.proof_image),
  withProof.proof_image,
);
check('tanpa token -> 401', (await rawStatus('/files/proofs/' + withProof.proof_image)) === 401);
check('oleh admin -> 200', (await rawStatus('/files/proofs/' + withProof.proof_image, auth(ADMIN))) === 200);
check('oleh orang lain -> 403', (await rawStatus('/files/proofs/' + withProof.proof_image, auth(INTRUDER))) === 403);
check('path traversal ditolak', [400, 404].includes(await rawStatus('/files/proofs/..%2F..%2F.env', auth(ADMIN))));

console.log('\n== 8. Alur galang dana milik user ==');
const created = await call('/projects', {
  method: 'POST',
  headers: json(USER),
  body: JSON.stringify({
    title: 'Uji Galang Dana E2E',
    description: 'Deskripsi pengujian yang cukup panjang untuk lolos validasi minimal.',
    category: 'PENDIDIKAN',
    target_donation: 5000000,
    deadline: futureDate(90),
    status: 'approved',
    current_donation: 999999999,
  }),
});
check(
  'project dibuat pending, bukan approved seperti yang dikirim client',
  created.status === 201 && created.body.data.status === 'pending' && Number(created.body.data.current_donation) === 0,
  JSON.stringify(created.body).slice(0, 160),
);
const newId = created.body?.data?.id;

const editOwn = await call('/projects/' + newId, {
  method: 'PUT',
  headers: json(USER),
  body: '{"title":"Judul Sudah Diperbaiki"}',
});
check('pemilik bisa edit saat pending', editOwn.status === 200, JSON.stringify(editOwn.body).slice(0, 120));

const editOther = await call('/projects/' + newId, {
  method: 'PUT',
  headers: json(INTRUDER),
  body: '{"title":"Diambil alih"}',
});
check('orang lain tidak bisa edit -> 403', editOther.status === 403);

const rejectNoReason = await call('/admin/projects/' + newId + '/status', {
  method: 'PUT',
  headers: json(ADMIN),
  body: '{"status":"rejected"}',
});
check('tolak tanpa alasan -> 400', rejectNoReason.status === 400);

const rejectOk = await call('/admin/projects/' + newId + '/status', {
  method: 'PUT',
  headers: json(ADMIN),
  body: '{"status":"rejected","rejection_reason":"Deskripsi belum menjelaskan penggunaan dana."}',
});
check('tolak dengan alasan -> 200', rejectOk.status === 200);

const notif = await call('/notifications', { headers: auth(USER) });
check(
  'pemilik menerima notifikasi penolakan',
  notif.body.data.notifications.some((n) => n.title.includes('Ditolak')),
  JSON.stringify(notif.body.data.notifications[0]?.title),
);
check(
  'badge unread-count jalan',
  (await call('/notifications/unread-count', { headers: auth(USER) })).body.data.unread_count > 0,
);

// Bersihkan project uji.
await call('/admin/projects/' + newId, { method: 'DELETE', headers: auth(ADMIN) });

console.log('\n' + '='.repeat(46));
console.log('  HASIL: ' + pass + ' lulus, ' + fail + ' gagal');
console.log('='.repeat(46));

server.close();
process.exit(fail ? 1 : 0);
