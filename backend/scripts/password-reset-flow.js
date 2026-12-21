const BASE = process.env.API_BASE || 'http://localhost:4000/api';
async function req(path, opts={}) {
  const r = await fetch(BASE + path, { ...opts, headers: { 'Content-Type':'application/json', ...(opts.headers||{}) } });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}
const email = `smoke_${Date.now()}@example.com`;
const oldPass = 'password123';
const newPass = 'newpassword456';
(async () => {
  let r = await req('/auth/register', { method:'POST', body: JSON.stringify({ first_name:'Smoke', last_name:'Test', email, password: oldPass, confirm_password: oldPass, terms_accepted:true, privacy_acknowledged:true, terms_version:'2026-12-19', privacy_version:'2026-12-19', role:'client' }) });
  console.log('register', r.status, r.json?.success);
  r = await req('/auth/forgot-password', { method:'POST', body: JSON.stringify({ email }) });
  console.log('forgot', r.status, r.json?.success, !!r.json?.data?.reset_token);
  const token = r.json?.data?.reset_token;
  if (!token) { console.log('no token, abort'); process.exit(1); }
  r = await req('/auth/reset-password', { method:'POST', body: JSON.stringify({ token, new_password: newPass }) });
  console.log('reset', r.status, r.json?.success);
  r = await req('/auth/login', { method:'POST', body: JSON.stringify({ email, password: oldPass }) });
  console.log('old password login (expect fail)', r.status, r.json?.success);
  r = await req('/auth/login', { method:'POST', body: JSON.stringify({ email, password: newPass }) });
  console.log('new password login (expect pass)', r.status, r.json?.success);
  r = await req('/auth/reset-password', { method:'POST', body: JSON.stringify({ token, new_password: 'another123' }) });
  console.log('reuse token (expect fail)', r.status, r.json?.success);
})();
