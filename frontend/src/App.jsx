import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api, assetUrl } from './api/client';
import { useAuth } from './context/AuthContext';
import SellerProducts from './pages/SellerProducts';
import AdminPanel from './pages/AdminPanel';
import SellerOrders from './pages/SellerOrders';
import Inquiries from './pages/Inquiries';
import LiveStreams from './pages/LiveStreams';
import WatchStream from './pages/WatchStream';
import SellerLive from './pages/SellerLive';
import SellerBroadcast from './pages/SellerBroadcast';
import SellerWallet from './pages/SellerWallet';
import Addresses from './pages/Addresses';
import Profile from './pages/Profile';
import LegalPages from './pages/LegalPages';
import CookieConsent, { openCookieSettings } from './components/CookieConsent';
import SellerLayout from './components/SellerLayout';
import FooterSocialLinks from './components/SocialLinks';
import AppDownload from './components/AppDownload';
import HomeCarousel from './components/HomeCarousel';
import { BootScreen, LoadingState, Spinner, Skeleton, SkeletonGrid, SkeletonTable, SkeletonDetail } from './components/Loading';

function Nav() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  return (
    <header className={`nav${menuOpen ? ' menu-open' : ''}`}>
      <Link className="brand" to="/"><img className="brand-logo" src="/logo.jpg" alt="BSDO Sale home"/><span>BSDO<span className="brand-light">SALE</span></span></Link>
      <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={()=>setMenuOpen(open=>!open)}><span>{menuOpen ? '\u2715' : '\u2630'}</span><span className="menu-toggle-label">Menu</span></button>
      <nav className="links" id="site-navigation" onClick={()=>setMenuOpen(false)}>
        <Link to="/">Products</Link>
        <Link to="/cart">Cart</Link>
        <Link to="/live">Live</Link>
        {user && <Link to="/orders">My Orders</Link>}
        {user && <Link to="/inquiries">Inquiries</Link>}
        {user && <Link to="/addresses">Addresses</Link>}
        {user && <Link to="/profile">My Profile</Link>}
        {user?.role === 'seller' && <Link to="/seller">Seller studio</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
      </nav>
      <div className="auth">
        {user ? (
          <>
          <span className="user-greeting">Hi, {user.first_name}</span>
            <button className="btn secondary" disabled={signingOut} onClick={async () => { setSigningOut(true); try { await logout(); nav('/'); } finally { setSigningOut(false); } }}>{signingOut && <Spinner />} {signingOut ? 'Signing out…' : 'Logout'}</button>
          </>
        ) : (
          <>
            <Link className="btn secondary" to="/login">Login</Link>
            <Link className="btn" to="/register">Register</Link>
          </>
        )}
      </div>
    </header>
  );
}

function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { user } = useAuth();
  const load = async (query=q, selectedCategory=categoryId) => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ limit:'24' });
      if (query) params.set('q', query);
      if (selectedCategory) params.set('category_id', selectedCategory);
      const r = await api(`/products/list?${params}`);
      setProducts(r.data.products || []);
    } catch (e) {
      setLoadError(e.message || 'We could not load products right now. Please try again.');
    } finally { setLoading(false); }
  };
  useEffect(() => {
    load('', '');
    api('/categories/list').then(r => setCategories((r.data.categories || []).filter(c => !c.status || c.status === 'active'))).catch(() => {});
  }, []);
  const selectCategory = (id) => { setCategoryId(id); load(q, id); };
  return (
    <div className="container">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> LOCAL FINDS, GOOD FINDS</span>
          <h1>Discover something<br/><em>worth keeping.</em></h1>
          <p>Shop unique finds from independent sellers all around the world. Find your next favorite, all in one place.</p>
          <div className="hero-actions"><a className="btn hero-shop-btn" href="#catalog">Explore the marketplace <span aria-hidden="true">↓</span></a><Link className="hero-live-link" to="/live"><span className="live-dot"/> Watch live shopping <span aria-hidden="true">↗</span></Link></div>
        </div>
        <form className="search" onSubmit={(e)=>{e.preventDefault(); load(q);}}>
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input aria-label="Search products" value={q} onChange={e=>setQ(e.target.value)} placeholder="What are you looking for?" />
          <button className="btn" type="submit">Find items <span aria-hidden="true">↗</span></button>
        </form>
      </section>
      <HomeCarousel />
      <section className="category-section" aria-label="Shop by category">
        <div className="section-heading"><div><span className="eyebrow">A GOOD PLACE TO START</span><h2>Explore by category</h2></div><span className="catalog-note">Find just what you have in mind.</span></div>
        <div className="category-list">
          <button className={`category-chip ${!categoryId ? 'selected' : ''}`} onClick={()=>selectCategory('')}><span className="category-icon">✳</span><span>Everything</span><span className="category-arrow">↗</span></button>
          {categories.slice(0,7).map((c,i)=><button key={c.id} className={`category-chip ${String(categoryId)===String(c.id) ? 'selected' : ''}`} onClick={()=>selectCategory(String(c.id))}><span className="category-icon">{['⌂','✿','◈','▣','◇','♧','✦'][i%7]}</span><span>{c.name}</span><span className="category-arrow">↗</span></button>)}
        </div>
      </section>
      <div className="trust-strip"><div><span className="trust-icon">◎</span><span><strong>Made for local discovery</strong><small>Shop from sellers across Rwanda</small></span></div><div><span className="trust-icon">♡</span><span><strong>Talk directly to sellers</strong><small>Ask questions before you order</small></span></div><div><span className="trust-icon">◉</span><span><strong>See products come to life</strong><small>Join a live shopping stream</small></span></div></div>
      <section className="catalog-section" id="catalog">
      <div className="catalog-heading"><div><span className="eyebrow">THE MARKETPLACE</span><h2>{categoryId ? categories.find(c=>String(c.id)===String(categoryId))?.name || 'Explore products' : q ? `Results for “${q}”` : 'Fresh from the community'}</h2></div><span className="catalog-note">{products.length} items to explore</span></div>
      {loadError && <div className="catalog-error"><span>{loadError}</span><button className="btn secondary" onClick={()=>load()}>Try again</button></div>}
      {loading ? <><LoadingState compact text="Finding good things…" /><SkeletonGrid count={8} /></> : (
        <div className="grid">
          {products.map(p => (
            <Link to={`/products/${p.id}`} className="card product" key={p.id}>
              <div className="imgwrap">
                {p.image_url ? <img src={assetUrl(p.image_url)} alt={p.name} /> : <div className="placeholder">BSDO <span>✳</span></div>}
              </div>
              <div className="pbody">
                <h3>{p.name}</h3>
                <p className="seller-line"><span className="seller-avatar">{(p.store_name || p.seller_first_name || 'S').slice(0,1).toUpperCase()}</span>{p.store_name || `${p.seller_first_name||''} ${p.seller_last_name||''}`}</p>
                <div className="product-bottom"><strong>{Number(p.price).toLocaleString()} <small>RWF</small></strong><span className="stock-line">{p.stock > 0 ? 'In stock' : 'Sold out'} <i /></span></div>
              </div>
            </Link>
          ))}
          {!products.length && <div className="empty-state"><span>✳</span><h3>No products found</h3><p>Try another search and see what turns up.</p></div>}
        </div>
      )}
      </section>
      <section className="how-section">
        <div className="how-intro"><span className="eyebrow">SIMPLE BY DESIGN</span><h2>From browsing<br/><em>to yours.</em></h2><p>Discover something special and connect with the person behind it.</p><Link className="text-link" to="/">Start exploring <span>↗</span></Link></div>
        <div className="how-steps"><article><span className="step-number">01</span><div className="step-icon">⌕</div><h3>Find your thing</h3><p>Browse local finds or search for exactly what you need.</p></article><article><span className="step-number">02</span><div className="step-icon">✉</div><h3>Connect with a seller</h3><p>Ask a question and get the details directly from the source.</p></article><article><span className="step-number">03</span><div className="step-icon">♡</div><h3>Make it yours</h3><p>Add it to your cart and keep track of your orders in one place.</p></article></div>
      </section>
      <section className="seller-banner"><div><span className="eyebrow">YOUR SHOP, YOUR WAY</span><h2>Have something good<br/>to share?</h2><p>Set up your seller account and bring your products to the BSDO community.</p></div><Link className="btn seller-cta" to={user?.role === 'seller' ? '/seller/products' : '/register'}>{user?.role === 'seller' ? 'Manage your products' : 'Start selling'} <span aria-hidden="true">↗</span></Link><span className="seller-spark" aria-hidden="true">✳</span></section>
    </div>
  );
}

function ProductDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  const [inqMsg, setInqMsg] = useState('');
  const [inqStatus, setInqStatus] = useState('');
  const [inqLinkId, setInqLinkId] = useState(null);
  const [inquiryConsent, setInquiryConsent] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    let active = true;
    setLoading(true); setMsg('');
    (async ()=>{ try{ const r=await api(`/products/detail?id=${id}`); if (active) setP(r.data.product);} catch(e){ if (active) setMsg(e.message);} finally { if (active) setLoading(false);} })();
    return () => { active = false; };
  }, [id]);
  const addToCart = async () => {
    setAdding(true);
    try { await api('/cart/add', { method:'POST', body: JSON.stringify({ product_id: Number(id), quantity: 1 }) }); setMsg('Added to cart.'); }
    catch(e){ setMsg(e.message); }
    finally { setAdding(false); }
  };
  const sendInquiry = async (e) => {
    e.preventDefault();
    setInqStatus('');
    setInqLinkId(null);
    setSending(true);
    try {
      const r = await api('/inquiries/create', { method:'POST', body: JSON.stringify({ product_id: Number(id), subject: `Inquiry about ${p?.name || 'product'}`, message: inqMsg, consent_confirmed: inquiryConsent, consent_version: '2026-12-19' }) });
      setInqMsg(''); setInqStatus('Inquiry sent.'); setInqLinkId(r.data.inquiry_id);
    } catch(e){ setInqStatus(e.message); }
    finally { setSending(false); }
  };
  if (loading) return <SkeletonDetail />;
  if (!p) return <div className="container"><p>{msg || 'Product not found.'}</p></div>;
  return (
    <div className="container detail">
      <div className="detail-img">{p.image_url ? <img src={assetUrl(p.image_url)} alt={p.name} /> : <div className="placeholder">No image</div>}</div>
      <div>
        <h1>{p.name}</h1>
        <p className="muted">{p.store_name || ''}</p>
        <p className="price">{Number(p.price).toLocaleString()} RWF</p>
        <p>{p.description || 'No description.'}</p>
        <p className="muted small">Stock: {p.stock} {p.city ? `| ${p.city}` : ''} {p.country ? `, ${p.country}` : ''}</p>
        {user ? <button className="btn" onClick={addToCart} disabled={adding}>{adding && <Spinner />} {adding ? 'Adding…' : 'Add to cart'}</button> : <Link className="btn" to="/login">Login to buy</Link>}
        {msg && <p className="msg">{msg}</p>}
        <hr style={{margin:'20px 0', border:'none', borderTop:'1px solid #e5e7eb'}} />
        <h3>Ask the seller</h3>
        {user ? (
          <form onSubmit={sendInquiry} className="form" style={{padding:0,border:'none'}}>
            <div className="consent-check"><span>Your message and account name will be shared with this seller to answer your question.</span><input type="checkbox" aria-label="I agree to share my message and account name with this seller" checked={inquiryConsent} onChange={e=>setInquiryConsent(e.target.checked)} required /></div>
            <label>Message to seller<textarea aria-label="Message to seller" value={inqMsg} onChange={e=>setInqMsg(e.target.value)} rows={3} placeholder="Write your question..." required /></label>
            <button className="btn secondary" type="submit" disabled={!inquiryConsent || sending}>{sending && <Spinner />} {sending ? 'Sending…' : 'Send inquiry to seller'}</button>
            {inqStatus && <p className="msg">{inqStatus} {inqLinkId && <Link className="text-link" to={`/inquiries?inquiry=${inqLinkId}`}>View this conversation ↗</Link>}</p>}
          </form>
        ) : <p className="muted">Login to contact the seller.</p>}
      </div>
    </div>
  );
}

function Login() {
  const { login } = useAuth(); const nav = useNavigate();
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [err,setErr]=useState(''); const [busy,setBusy]=useState(false);
  return (
    <div className="container narrow">
      <h1>Login</h1>
      <form className="form" onSubmit={async (e)=>{e.preventDefault(); setErr(''); setBusy(true); try{ const r = await login(email,password); const role = r?.data?.user?.role; nav(role === 'admin' ? '/admin' : role === 'seller' ? '/seller' : '/'); } catch(e){ setErr(e.message);} finally { setBusy(false); } }}>
        <label>Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required/></label>
        <label>Password<input value={password} onChange={e=>setPassword(e.target.value)} type="password" required/></label>
        {err && <p className="error">{err}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy && <Spinner />} {busy ? 'Signing in…' : 'Login'}</button>
      </form>
      <p className="muted"><Link to="/forgot-password">Forgot password?</Link></p>
    </div>
  );
}

function ForgotPassword() {
  const nav = useNavigate();
  const [email,setEmail]=useState('');
  const [token,setToken]=useState('');
  const [password,setPassword]=useState('');
  const [msg,setMsg]=useState('');
  const [err,setErr]=useState('');
  const [reqBusy,setReqBusy]=useState(false);
  const [resetBusy,setResetBusy]=useState(false);
  const request = async (e)=>{
    e.preventDefault(); setErr(''); setMsg(''); setReqBusy(true);
    try {
      const r = await api('/auth/forgot-password', { method:'POST', body: JSON.stringify({ email }) });
      setMsg(r.message || 'If the account exists, a reset token was created.');
      if (r.data?.reset_token) setToken(r.data.reset_token);
    } catch(e){ setErr(e.message); }
    finally { setReqBusy(false); }
  };
  const reset = async (e)=>{
    e.preventDefault(); setErr(''); setMsg(''); setResetBusy(true);
    try {
      await api('/auth/reset-password', { method:'POST', body: JSON.stringify({ token, new_password: password }) });
      setMsg('Password reset successful. You can now log in.');
      setTimeout(()=>nav('/login'), 1200);
    } catch(e){ setErr(e.message); }
    finally { setResetBusy(false); }
  };
  return (
    <div className="container narrow">
      <h1>Reset password</h1>
      <form className="form" onSubmit={request}>
        <label>Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required/></label>
        <button className="btn secondary" type="submit" disabled={reqBusy}>{reqBusy && <Spinner />} {reqBusy ? 'Sending…' : 'Request reset token'}</button>
      </form>
      <form className="form" onSubmit={reset}>
        <label>Reset token<input value={token} onChange={e=>setToken(e.target.value)} placeholder="Paste token" required/></label>
        <label>New password<input value={password} onChange={e=>setPassword(e.target.value)} type="password" minLength={6} required/></label>
        {msg && <p className="muted">{msg}</p>}
        {err && <p className="error">{err}</p>}
        <button className="btn" type="submit" disabled={resetBusy}>{resetBusy && <Spinner />} {resetBusy ? 'Updating…' : 'Set new password'}</button>
      </form>
      <p className="muted"><Link to="/login">Back to login</Link></p>
    </div>
  );
}

function Register() {
  const { register } = useAuth(); const nav = useNavigate();
  const initialRef = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get('ref') || params.get('invite') || params.get('referral_code') || '';
  };
  const [form,setForm]=useState({first_name:'',last_name:'',email:'',password:'',confirm_password:'',role:'client',referral_code:initialRef()});
  const [err,setErr]=useState('');
  const [busy,setBusy]=useState(false);
  const [termsAccepted,setTermsAccepted]=useState(false);
  const set=(k)=>(e)=>setForm({...form,[k]:e.target.value});
  return (
    <div className="container narrow">
      <h1>Register</h1>
      <form className="form" onSubmit={async (e)=>{e.preventDefault(); setErr(''); setBusy(true); try{ await register({...form, referral_code:(form.referral_code||'').trim() || undefined, terms_accepted:termsAccepted, privacy_acknowledged:termsAccepted, terms_version:'2026-12-19', privacy_version:'2026-12-19'}); nav('/'); } catch(e){ setErr(e.message);} finally { setBusy(false); } }}>
        <div className="two"><label>First name<input value={form.first_name} onChange={set('first_name')} required/></label><label>Last name<input value={form.last_name} onChange={set('last_name')} required/></label></div>
        <label>Email<input value={form.email} onChange={set('email')} type="email" required/></label>
        <label>Role<select value={form.role} onChange={set('role')}><option value="client">Client</option><option value="seller">Seller</option></select></label>
        {form.role==='seller' && <><label>Store name<input value={form.store_name||''} onChange={set('store_name')} required /></label><label>Business type<input value={form.business_type||''} onChange={set('business_type')} required /></label></>}
        <label>Invitation code <span className="muted small">(optional)</span>
          <input value={form.referral_code||''} onChange={set('referral_code')} placeholder="e.g. SELLER000042" autoComplete="off" />
        </label>
        <label>Password<input value={form.password} onChange={set('password')} type="password" required/></label>
        <label>Confirm password<input value={form.confirm_password} onChange={set('confirm_password')} type="password" required/></label>
        <div className="consent-check"><span>I agree to the <Link to="/legal/terms">Terms &amp; conditions</Link> and acknowledge the <Link to="/legal/privacy">Privacy policy</Link>.</span><input type="checkbox" aria-label="I agree to the terms and acknowledge the privacy policy" checked={termsAccepted} onChange={e=>setTermsAccepted(e.target.checked)} required /></div>
        {err && <p className="error">{err}</p>}
        <button className="btn" type="submit" disabled={!termsAccepted || busy}>{busy && <Spinner />} {busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </div>
  );
}

function Cart() {
  const { user } = useAuth();
  const [items,setItems]=useState([]); const [total,setTotal]=useState(0); const [msg,setMsg]=useState('');
  const [loading,setLoading]=useState(true); const [checkingOut,setCheckingOut]=useState(false); const [removingId,setRemovingId]=useState(null);
  const [termsAccepted,setTermsAccepted]=useState(false);
  const load = async ()=>{ setLoading(true); try{ const r=await api('/cart/list'); setItems(r.data.cart_items||[]); setTotal(r.data.total_amount||0);} catch(e){ setMsg(e.message);} finally { setLoading(false); } };
  useEffect(()=>{ if(user) load(); },[user]);
  const remove = async (product_id)=>{ setRemovingId(product_id); try { await api('/cart/remove',{method:'POST', body: JSON.stringify({product_id})}); await load(); } catch(e){ setMsg(e.message); } finally { setRemovingId(null); } };
  const checkout = async ()=>{ setCheckingOut(true); try{ const r=await api('/orders/create',{method:'POST', body: JSON.stringify({items: items.map(i=>({product_id:i.product_id, quantity:i.quantity})), terms_accepted: termsAccepted, terms_version:'2026-12-19'})}); setMsg(`Order placed: ${r.data.order.order_number}`); await load(); } catch(e){ setMsg(e.message);} finally { setCheckingOut(false); } };
  if (!user) return <div className="container"><p>Please <Link to="/login">login</Link> to view your cart.</p></div>;
  return (
    <div className="container">
      <h1>Cart</h1>
      {msg && <p className="msg">{msg}</p>}
      {loading ? <LoadingState compact text="Loading your cart…" /> : !items.length ? <p>Your cart is empty.</p> : (
        <>
          <table className="table"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>
            <tbody>{items.map(it=> (<tr key={it.id}><td>{it.name}</td><td>{Number(it.price).toLocaleString()}</td><td>{it.quantity}</td><td>{(Number(it.price)*it.quantity).toLocaleString()}</td><td><button className="btn secondary" aria-label={`Remove ${it.name} from cart`} onClick={()=>remove(it.product_id)} disabled={removingId === it.product_id}>{removingId === it.product_id ? <Spinner /> : null} {removingId === it.product_id ? 'Removing…' : 'Remove'}</button></td></tr>))}</tbody>
          </table>
          <div className="consent-check checkout-consent"><span>I agree to the <Link to="/legal/terms">Terms &amp; conditions</Link> and have read the <Link to="/legal/refunds">Refund policy</Link> and <Link to="/legal/privacy">Privacy policy</Link>.</span><input type="checkbox" aria-label="I agree to the terms and have read the refund and privacy policies" checked={termsAccepted} onChange={e=>setTermsAccepted(e.target.checked)} /></div>
          <div className="row end"><strong>Total: {Number(total).toLocaleString()} RWF</strong><button className="btn" onClick={checkout} disabled={!termsAccepted || checkingOut}>{checkingOut && <Spinner />} {checkingOut ? 'Placing order…' : 'Place order'}</button></div>
        </>
      )}
    </div>
  );
}

function Orders() {
  const { user } = useAuth(); const [orders,setOrders]=useState([]); const [msg,setMsg]=useState(''); const [loading,setLoading]=useState(true);
  useEffect(()=>{ if(user) (async()=>{ setLoading(true); try{ const r=await api('/orders/my'); setOrders(r.data.orders||[]);} catch(e){ setMsg(e.message);} finally { setLoading(false); } })(); },[user]);
  if (!user) return <div className="container"><p>Please login.</p></div>;
  return <div className="container"><h1>My Orders</h1>{msg && <p className="error">{msg}</p>}
    {loading ? <SkeletonTable rows={4} cols={4} /> :
    <table className="table"><thead><tr><th>Order #</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
      <tbody>{orders.map(o=>(<tr key={o.id}><td>{o.order_number}</td><td>{Number(o.total_amount).toLocaleString()} RWF</td><td>{o.status}</td><td>{new Date(o.created_at).toLocaleString()}</td></tr>))}{!orders.length && <tr><td colSpan="4" className="muted">No orders yet.</td></tr>}</tbody>
    </table>}
  </div>;
}

function SellerDash() {
  const { user } = useAuth(); const [data,setData]=useState(null); const [msg,setMsg]=useState(''); const [loading,setLoading]=useState(true);
  useEffect(()=>{ if(user) (async()=>{ try{ const r=await api('/seller/dashboard'); setData(r.data);} catch(e){ setMsg(e.message);} finally { setLoading(false); } })(); },[user]);
  const counts = data?.counts || {};
  const stats = [
    { icon: '▤', label: 'Active listings', value: counts.products, to: '/seller/products' },
    { icon: '▣', label: 'Order items', value: counts.orders, to: '/seller/orders' },
  ];
  const quick = [
    { icon: '＋', label: 'Add a product', hint: 'Create a new listing', to: '/seller/products' },
    { icon: '✉', label: 'Answer buyers', hint: 'Open your inbox', to: '/seller/inquiries' },
    { icon: '◉', label: 'Go live', hint: 'Start a shopping stream', to: '/seller/live' },
    { icon: '◈', label: 'Get paid', hint: 'Balance and payouts', to: '/seller/wallet' },
    { icon: '\u2733', label: 'Invite & earn', hint: 'Copy your invitation link', to: '/seller/wallet' },
  ];
  return (
    <div className="seller-dash">
      {msg && <p className="seller-flash bad">{msg}</p>}
      {loading && <LoadingState compact text="Loading studio overview…" tone="seller" />}
      <div className="seller-stats">
        {stats.map((s) => <Link key={s.label} className="seller-stat" to={s.to}>
          <span className="seller-stat-icon" aria-hidden="true">{s.icon}</span>
          <span className="seller-stat-value">{s.value == null ? '—' : Number(s.value).toLocaleString()}</span>
          <span className="seller-stat-label">{s.label}</span>
        </Link>)}
        <div className="seller-stat seller-stat-shop">
          <span className="seller-stat-icon" aria-hidden="true">✳</span>
          <strong>{user?.store_name || 'Your shop'}</strong>
          <span className="seller-stat-label">Seller studio</span>
        </div>
      </div>
      <div className="seller-quick-grid">
        {quick.map((q) => <Link key={q.label} className="seller-quick" to={q.to}>
          <span className="seller-quick-icon" aria-hidden="true">{q.icon}</span>
          <strong>{q.label}</strong>
          <small>{q.hint}</small>
          <span className="seller-quick-arrow" aria-hidden="true">↗</span>
        </Link>)}
      </div>
    </div>
  );
}

function AdminDash() {
  const { user } = useAuth(); const [data,setData]=useState(null); const [msg,setMsg]=useState('');
  useEffect(()=>{ if(user) (async()=>{ try{ const r=await api('/admin/dashboard'); setData(r.data);} catch(e){ setMsg(e.message);} })(); },[user]);
  if (!user) return <div className="container"><p>Please login.</p></div>;
  return <div className="container"><h1>Admin Dashboard</h1>{msg && <p className="error">{msg}</p>}{data && <div className="stats">
    <div className="stat"><div className="num">{data.counts.users}</div><div className="muted">Users</div></div>
    <div className="stat"><div className="num">{data.counts.products}</div><div className="muted">Products</div></div>
    <div className="stat"><div className="num">{data.counts.orders}</div><div className="muted">Orders</div></div>
    <div className="stat"><div className="num">{data.counts.live_streams}</div><div className="muted">Live streams</div></div>
  </div>}</div>;
}

export default function App() {
  const location = useLocation();
  const nav = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isSeller = location.pathname === '/seller' || location.pathname.startsWith('/seller/');
  const isConsole = isAdmin || isSeller;

  // Console users land in their own workspace instead of the customer storefront.
  // "View marketplace" links use /?browse=1, which flags the tab so they can
  // keep browsing the shop until the site is opened in a fresh tab.
  useEffect(() => {
    if (location.pathname !== '/') return;
    const params = new URLSearchParams(location.search);
    if (params.has('browse')) {
      try { sessionStorage.setItem('bsdo_browse_store', '1'); } catch {}
      return;
    }
    const role = user?.role;
    if (role !== 'admin' && role !== 'seller') return;
    let browsing = false;
    try { browsing = sessionStorage.getItem('bsdo_browse_store') === '1'; } catch {}
    if (!browsing) nav(role === 'admin' ? '/admin' : '/seller', { replace: true });
  }, [user, location.pathname, location.search, nav]);

  if (authLoading) return <BootScreen />;

  return (
    <div className={isAdmin ? 'app app-admin' : isSeller ? 'app app-seller' : 'app'}>
      {!isConsole && <Nav />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/inquiries" element={<Inquiries />} />
          <Route path="/live" element={<LiveStreams />} />
          <Route path="/live/:id" element={<WatchStream />} />
          <Route path="/addresses" element={<Addresses />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/seller" element={<SellerLayout />}>
            <Route index element={<SellerDash />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="orders" element={<SellerOrders />} />
            <Route path="inquiries" element={<Inquiries initialMode="seller" />} />
            <Route path="live" element={<SellerLive />} />
            <Route path="live/:id/broadcast" element={<SellerBroadcast />} />
            <Route path="wallet" element={<SellerWallet />} />
            <Route path="profile" element={<Profile inConsole />} />
          </Route>
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/legal/:kind" element={<LegalPages />} />
        </Routes>
      </main>
      {!isConsole && <footer className="site-footer">
        <CookieConsent />
        <div className="footer-main">
          <div className="footer-brand-block">
            <Link className="footer-brand" to="/"><img className="brand-logo" src="/logo.jpg" alt="BSDO Sale home"/><span>BSDO<span className="brand-light">SALE</span></span></Link>
            <p>Good finds, local makers, and a marketplace that brings Rwanda closer.</p>
            <FooterSocialLinks />
          </div>
          <div className="footer-nav-block">
            <span className="footer-label">EXPLORE</span>
            <Link to="/">Shop products</Link>
            <Link to="/live">Live shopping</Link>
            <Link to="/cart">Your cart</Link>
          </div>
          <div className="footer-legal-block">
            <span className="footer-label">POLICIES &amp; HELP</span>
            <Link to="/legal/privacy">Privacy policy</Link>
            <Link to="/legal/terms">Terms &amp; conditions</Link>
            <Link to="/legal/cookies">Cookie policy</Link>
            <Link to="/legal/refunds">Refunds &amp; cancellations</Link>
            <Link to="/legal/accessibility">Accessibility</Link>
            <button type="button" onClick={openCookieSettings}>Cookie settings</button>
            <small className="operator-detail">Business/operator contact details are pending confirmation.</small>
          </div>
          <div className="footer-credit">
            <span className="footer-label">MADE WITH PURPOSE</span>
            <p>Designed and developed by</p>
            <a href="https://hermogene.vercel.app/" target="_blank" rel="noreferrer">Hermonova Capital <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <AppDownload />
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} BSDO Sale. All rights reserved.</span>
          <span className="footer-location"><i /> Built for Rwanda</span>
        </div>
      </footer>}
    </div>
  );
}
