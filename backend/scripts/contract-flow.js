const BASE = process.env.API_BASE || 'http://localhost:4000/api';
async function req(path, opts={}) {
  const headers = { 'Content-Type':'application/json', ...(opts.headers||{}) };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const r = await fetch(BASE + path, { ...opts, headers });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}
function ok(name, cond, extra='') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' - '+extra : ''}`);
  if (!cond) process.exitCode = 1;
}
(async () => {
  const s = Date.now();
  // seller
  let r = await req('/auth/register', { method:'POST', body: JSON.stringify({ first_name:'Seller', last_name:'Smoke', email:`seller_${s}@example.com`, password:'password123', confirm_password:'password123', terms_accepted:true, privacy_acknowledged:true, terms_version:'2026-12-19', privacy_version:'2026-12-19', role:'seller', store_name:`Smoke Store ${s}`, business_type:'retail' }) });
  ok('seller register', r.status === 200 && r.json?.success === true && !!r.json?.data?.token, `status=${r.status}`);
  const sellerToken = r.json?.data?.token;

  // client
  r = await req('/auth/register', { method:'POST', body: JSON.stringify({ first_name:'Client', last_name:'Smoke', email:`client_${s}@example.com`, password:'password123', confirm_password:'password123', terms_accepted:true, privacy_acknowledged:true, terms_version:'2026-12-19', privacy_version:'2026-12-19', role:'client' }) });
  ok('client register', r.status === 200 && r.json?.success === true && !!r.json?.data?.token, `status=${r.status}`);
  const clientToken = r.json?.data?.token;

  // create product
  r = await req('/products', { method:'POST', token: sellerToken, body: JSON.stringify({ name:`Smoke Product ${s}`, description:'test', price: 1250, stock: 5, status:'active', rights_confirmed:true, rights_version:'2026-12-19' }) });
  ok('product create', r.status === 200 && r.json?.success === true && !!r.json?.data?.id, `status=${r.status}`);
  const productId = r.json?.data?.id;

  // public detail shows top-level product
  r = await req(`/products/detail?id=${productId}`);
  ok('product detail legacy top-level', r.json?.success === true && r.json?.product?.id === productId);

  // cart add
  r = await req('/cart/add', { method:'POST', token: clientToken, body: JSON.stringify({ product_id: productId, quantity: 2 }) });
  ok('cart add', r.status === 200 && r.json?.success === true, `status=${r.status}`);

  r = await req('/cart/list', { token: clientToken });
  const items = r.json?.cart_items || [];
  ok('cart list legacy top-level', Array.isArray(items) && items.some(i => i.product_id === productId));
  ok('cart total computed', Number(r.json?.total_amount) >= 2500, `total=${r.json?.total_amount}`);

  // order create from items
  r = await req('/orders/create', { method:'POST', token: clientToken, body: JSON.stringify({ items: [{ product_id: productId, quantity: 2 }], terms_accepted:true, terms_version:'2026-12-19' }) });
  ok('order create', r.status === 200 && r.json?.success === true && !!r.json?.order?.id, `status=${r.status}`);
  ok('order legacy top-level', !!r.json?.order?.order_number && r.json?.order?.status === 'pending');

  // stock decremented
  r = await req(`/products/detail?id=${productId}`);
  ok('stock decremented', Number(r.json?.product?.stock) === 3, `stock=${r.json?.product?.stock}`);

  // my orders
  r = await req('/orders/my', { token: clientToken });
  ok('my orders contains new order', r.json?.success === true && (r.json?.data?.orders || []).some(o => o.order_number));

  console.log('Contract flow done.');
})().catch(e=>{ console.error(e); process.exit(1); });
