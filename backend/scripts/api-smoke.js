const BASE = process.env.API_BASE || 'http://localhost:4000/api';
async function req(path, opts={}) {
  const r = await fetch(BASE + path, { ...opts, headers: { 'Content-Type':'application/json', ...(opts.headers||{}) } });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}
function ok(name, cond, extra='') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' - '+extra : ''}`);
  if (!cond) process.exitCode = 1;
}
(async () => {
  const health = await req('/health');
  ok('health status 200', health.status === 200, `status=${health.status}`);
  ok('health has success', health.json?.success === true);

  const products = await req('/products/list');
  ok('products status 200', products.status === 200, `status=${products.status}`);
  ok('products shape', products.json?.success === true && Array.isArray(products.json?.data?.products));
  ok('products legacy top-level', Array.isArray(products.json?.products) && typeof products.json?.total_items === 'number');

  const productsSearch = await req('/products/list?search=phone&min_price=0&max_price=999999999');
  ok('products legacy search params', productsSearch.status === 200 && productsSearch.json?.success === true);

  const cats = await req('/categories/list');
  ok('categories status 200', cats.status === 200, `status=${cats.status}`);
  ok('categories array', Array.isArray(cats.json?.data?.categories));
  ok('categories legacy top-level', Array.isArray(cats.json?.categories));

  const streams = await req('/live_streams/list');
  ok('live list status 200', streams.status === 200, `status=${streams.status}`);
  ok('live legacy shape', Array.isArray(streams.json?.streams) && streams.json?.pagination?.current_page === 1);

  const cart = await req('/cart/list');
  ok('cart requires auth', cart.status === 401, `status=${cart.status}`);
  ok('cart error shape', cart.json?.success === false);

  const forgot = await req('/auth/forgot-password', { method:'POST', body: JSON.stringify({ email: `smoke_${Date.now()}@example.com` }) });
  ok('forgot-password status 200', forgot.status === 200, `status=${forgot.status}`);
  ok('forgot-password no enumeration', forgot.json?.success === true && !forgot.json?.data?.reset_token);

  const loginBad = await req('/auth/login', { method:'POST', body: JSON.stringify({ email:'nope@example.com', password:'bad' }) });
  ok('login bad creds 401/400', [400,401].includes(loginBad.status), `status=${loginBad.status}`);
  ok('error shape has success=false', loginBad.json?.success === false);

  console.log('Done.');
})().catch(e=>{ console.error(e); process.exit(1); });
