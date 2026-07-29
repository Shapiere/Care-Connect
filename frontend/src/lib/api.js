/**
 * Satu-satunya pintu keluar untuk semua panggilan ke backend.
 *
 * Sebelumnya setiap halaman menyusun URL-nya sendiri dan hasilnya tidak
 * konsisten: panggilan API memakai `${BASE}/projects` (butuh BASE berakhiran
 * /api) sementara gambar memakai `${BASE}/uploads/x` (butuh BASE tanpa /api).
 * Keduanya tidak mungkin benar bersamaan, ditambah empat file tidak punya
 * fallback sehingga menghasilkan fetch("undefined/...") saat .env belum dibuat.
 *
 * Sekarang VITE_API_URL berisi origin saja, dan modul ini yang menyusun path.
 */

const RAW_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export const API_URL = RAW_URL.replace(/\/+$/, '');
export const API_BASE = `${API_URL}/api`;

const TOKEN_KEY = 'careconnect_token';
const USER_KEY = 'careconnect_current_user';

export const AUTH_EVENT = 'careconnect:auth-changed';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors ?? {};
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const saveSession = ({ token, user }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { user } }));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { user: null } }));
};

/**
 * Cek kedaluwarsa token di sisi client.
 *
 * Tanpa ini, token yang sudah lewat masa berlaku tetap membuat UI menganggap
 * user masih login sementara setiap request balik 401 tanpa penjelasan.
 */
export const isTokenExpired = (token = getToken()) => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

const buildHeaders = (body, auth) => {
  const headers = {};
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

async function parseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export async function apiFetch(path, { method = 'GET', body, auth = true, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: buildHeaders(body, auth),
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi kamu.', 0);
  }

  const payload = await parseBody(res);

  if (!res.ok) {
    // Sesi habis atau token dirusak: bersihkan sesi sekali di sini supaya tidak
    // ada halaman yang menampilkan status "sudah login" yang keliru.
    if (res.status === 401 && ['TOKEN_EXPIRED', 'TOKEN_INVALID'].includes(payload?.code)) {
      clearSession();
    }
    throw new ApiError(payload?.message ?? `Permintaan gagal (${res.status}).`, res.status, payload?.errors);
  }

  return payload;
}

export const api = {
  get: (path, options) => apiFetch(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiFetch(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiFetch(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiFetch(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiFetch(path, { ...options, method: 'DELETE' }),
};

/** Gambar project yang sudah disetujui bersifat publik — cukup dipasang di src. */
export const projectImageUrl = (filename) => (filename ? `${API_BASE}/files/projects/${filename}` : null);

/**
 * Bukti transfer butuh header Authorization, jadi tidak bisa dipasang langsung
 * sebagai src/href. Ambil sebagai blob lalu pakai object URL.
 * Pemanggil wajib memanggil URL.revokeObjectURL saat selesai.
 */
export async function fetchProofObjectUrl(filename) {
  const res = await fetch(`${API_BASE}/files/proofs/${filename}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  if (!res.ok) {
    const payload = await parseBody(res);
    throw new ApiError(payload?.message ?? 'Bukti transfer tidak dapat dibuka.', res.status);
  }

  return URL.createObjectURL(await res.blob());
}
