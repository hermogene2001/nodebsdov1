export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');
export const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export function assetUrl(path) {
  if (!path) return '';
  return /^https?:/i.test(path) ? path : `${API_ORIGIN}/${String(path).replace(/^\/+/, '')}`;
}

export function getToken() {
  return localStorage.getItem('token');
}
export function setToken(token) {
  if (token) localStorage.setItem('token', token); else localStorage.removeItem('token');
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isForm = options.body instanceof FormData;
  if (!isForm) headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  return api('/uploads/image', { method: 'POST', body: fd });
}
