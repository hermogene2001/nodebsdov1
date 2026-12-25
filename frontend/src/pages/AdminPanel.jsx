import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, assetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AdminIcon from '../components/AdminIcon';
import { LoadingState, Spinner, SkeletonCards, SkeletonTable } from '../components/Loading';

const SKELETON_COLS = { users: 6, products: 7, orders: 6, categories: 5, withdrawals: 7, channels: 6, slips: 7, carousel: 7, social: 6, support: 6, settings: 3 };

const slipUrl = (p) => !p ? '#' : assetUrl(p);

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', icon: 'dashboard' }],
  },
  {
    label: 'Marketplace',
    items: [
      { key: 'users', label: 'Users', icon: 'users' },
      { key: 'products', label: 'Products', icon: 'products' },
      { key: 'orders', label: 'Orders', icon: 'orders' },
      { key: 'categories', label: 'Categories', icon: 'categories' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { key: 'withdrawals', label: 'Withdrawals', icon: 'withdrawals' },
      { key: 'channels', label: 'Payment channels', icon: 'channels' },
      { key: 'slips', label: 'Payment slips', icon: 'slips' },
    ],
  },
  {
    label: 'Content',
    items: [
      { key: 'carousel', label: 'Carousel', icon: 'carousel' },
      { key: 'social', label: 'Social links', icon: 'social' },
      { key: 'support', label: 'Support links', icon: 'support' },
      { key: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

const TITLES = {
  dashboard: { title: 'Command center', subtitle: 'A live overview of the BSDO marketplace.' },
  users: { title: 'Users', subtitle: 'Review accounts and control access.' },
  products: { title: 'Products', subtitle: 'Review and manage every listing on the marketplace.' },
  orders: { title: 'Orders', subtitle: 'Track and update every customer order.' },
  categories: { title: 'Categories', subtitle: 'Organise the catalog structure.' },
  withdrawals: { title: 'Withdrawals', subtitle: 'Approve or reject seller payouts.' },
  channels: { title: 'Payment channels', subtitle: 'Manage the accounts customers pay into.' },
  slips: { title: 'Payment slips', subtitle: 'Verify seller payment evidence.' },
  carousel: { title: 'Carousel', subtitle: 'Control the storefront hero slides.' },
  social: { title: 'Social links', subtitle: 'Manage the marketplace social presence.' },
  support: { title: 'Support links', subtitle: 'Help customers reach the right team.' },
  settings: { title: 'Settings', subtitle: 'Store configuration and public values.' },
};

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [counts, setCounts] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState({ first_name: '', last_name: '', email: '', phone: '', role: 'client', status: 'active', store_name: '', business_type: '', account_number: '', password: '' });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cats, setCats] = useState([]);
  const [productQuery, setProductQuery] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('all');
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({ name: '', description: '', image_url: '', price: '', stock: '', status: 'active', category_id: '', city: '', country: '', is_rental: 0 });
  const [withdrawals, setWithdrawals] = useState([]);
  const [channels, setChannels] = useState([]);
  const [slips, setSlips] = useState([]);
  const [carousel, setCarousel] = useState([]);
  const [editingCarouselId, setEditingCarouselId] = useState(null);
  const [social, setSocial] = useState([]);
  const [support, setSupport] = useState([]);
  const [settings, setSettings] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [catForm, setCatForm] = useState({ name: '', description: '', status: 'active' });
  const [chForm, setChForm] = useState({ name: '', type: 'mobile_money', details: '', account_name: '', account_number: '', is_active: 1 });
  const [carForm, setCarForm] = useState({ title: '', description: '', image_path: '', link_url: '', sort_order: 0, is_active: 1 });
  const [socForm, setSocForm] = useState({ name: '', url: '', icon: '', is_active: 1, sort_order: 0 });
  const [supForm, setSupForm] = useState({ name: '', url: '', description: '', icon: '', is_active: 1, sort_order: 0 });
  const [setForm, setSetForm] = useState({ key: '', value: '', description: '' });

  const load = async (silent = false) => {
    if (silent) setRefreshing(true); else { setLoading(true); setErr(''); }
    try {
      if (tab === 'dashboard') setCounts((await api('/admin/dashboard')).data?.counts || null);
      if (tab === 'users') setUsers((await api('/admin/users')).data.users || []);
      if (tab === 'products') {
        const [pr, cr] = await Promise.all([api('/admin/products'), api('/admin/categories')]);
        setProducts(pr.data.products || []);
        setCats(cr.data.categories || []);
      }
      if (tab === 'orders') setOrders((await api('/admin/orders')).data.orders || []);
      if (tab === 'categories') setCats((await api('/admin/categories')).data.categories || []);
      if (tab === 'withdrawals') setWithdrawals((await api('/admin/withdrawals')).data.withdrawals || []);
      if (tab === 'channels') setChannels((await api('/admin/payment-channels')).data.channels || []);
      if (tab === 'slips') setSlips((await api('/admin/payment-slips')).data.slips || []);
      if (tab === 'carousel') setCarousel((await api('/admin/carousel')).data.items || []);
      if (tab === 'social') setSocial((await api('/admin/social-links')).data.links || []);
      if (tab === 'support') setSupport((await api('/admin/support-links')).data.links || []);
      if (tab === 'settings') setSettings((await api('/settings')).data.settings || []);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); setRefreshing(false); }
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, tab]);

  const run = async (key, fn) => {
    setBusyKey(key); setMsg(''); setErr('');
    try { await fn(); }
    catch (e) { setErr(e.message); }
    finally { setBusyKey(''); }
  };
  const busyBtn = (key, label, busyText) => (
    busyKey === key ? <><Spinner /> {busyText || `${label}…`}</> : label
  );

  const emptyUserForm = { first_name: '', last_name: '', email: '', phone: '', role: 'client', status: 'active', store_name: '', business_type: '', account_number: '', password: '' };
  const go = (key) => { setTab(key); setSidebarOpen(false); setMsg(''); setErr(''); setEditingUserId(null); setUserForm(emptyUserForm); setEditingCarouselId(null); setCarForm({ title: '', description: '', image_path: '', link_url: '', sort_order: 0, is_active: 1 }); };

  const startEditUser = (u) => {
    setEditingUserId(u.id);
    setUserForm({
      first_name: u.first_name || '',
      last_name: u.last_name || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'client',
      status: u.status || 'active',
      store_name: u.store_name || '',
      business_type: u.business_type || '',
      account_number: u.account_number || '',
      password: '',
    });
    setMsg(''); setErr('');
  };
  const cancelEditUser = () => { setEditingUserId(null); setUserForm(emptyUserForm); };
  const saveUser = (e) => {
    e.preventDefault();
    if (!editingUserId) return;
    run('save-user', async () => {
      const { password, ...rest } = userForm;
      await api(`/admin/users/${editingUserId}`, { method: 'PUT', body: JSON.stringify(password ? { ...rest, password } : rest) });
      setMsg('User updated'); cancelEditUser(); await load(true);
    });
  };
  const setUserStatus = (id, status) => run(`user-status-${id}`, async () => {
    await api(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
    setMsg('User status updated'); await load(true);
  });
  const setOrderStatus = (id, status) => run(`order-status-${id}`, async () => {
    await api(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
    setMsg('Order status updated'); await load(true);
  });
  const saveCat = (e) => {
    e.preventDefault();
    run('save-cat', async () => {
      await api('/categories', { method: 'POST', body: JSON.stringify(catForm) });
      setCatForm({ name: '', description: '', status: 'active' }); setMsg('Category created'); await load(true);
    });
  };
  const delCat = (id) => { if (!confirm('Delete category?')) return; run(`del-cat-${id}`, async () => { await api(`/categories/${id}`, { method: 'DELETE' }); setMsg('Category deleted'); await load(true); }); };

  const startEditProduct = (p) => {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name || '',
      description: p.description || '',
      image_url: p.image_url || '',
      price: p.price ?? '',
      stock: p.stock ?? 0,
      status: p.status || 'active',
      category_id: p.category_id || '',
      city: p.city || '',
      country: p.country || '',
      is_rental: p.is_rental ? 1 : 0,
    });
    setMsg(''); setErr('');
  };
  const cancelEditProduct = () => { setEditingProductId(null); setProductForm({ name: '', description: '', image_url: '', price: '', stock: '', status: 'active', category_id: '', city: '', country: '', is_rental: 0 }); };
  const saveProduct = (e) => {
    e.preventDefault();
    if (!editingProductId) return;
    run('save-product', async () => {
      await api(`/admin/products/${editingProductId}`, { method: 'PUT', body: JSON.stringify({ ...productForm, price: Number(productForm.price), stock: Number(productForm.stock || 0), category_id: productForm.category_id ? Number(productForm.category_id) : null }) });
      setMsg('Product updated'); cancelEditProduct(); await load(true);
    });
  };
  const setProductStatus = (id, status) => run(`product-status-${id}`, async () => {
    await api(`/admin/products/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
    setMsg('Product status updated'); await load(true);
  });
  const delProduct = (id) => { if (!confirm('Delete this product? This cannot be undone.')) return; run(`del-product-${id}`, async () => { await api(`/admin/products/${id}`, { method: 'DELETE' }); if (editingProductId === id) cancelEditProduct(); setMsg('Product deleted'); await load(true); }); };

  const updateWithdrawal = (id, status) => run(`withdrawal-${id}`, async () => { await api('/admin/withdrawals/update', { method: 'POST', body: JSON.stringify({ id, status }) }); setMsg('Withdrawal updated'); await load(true); });
  const saveChannel = (e) => { e.preventDefault(); run('save-channel', async () => { await api('/admin/payment-channels', { method: 'POST', body: JSON.stringify(chForm) }); setChForm({ name: '', type: 'mobile_money', details: '', account_name: '', account_number: '', is_active: 1 }); setMsg('Channel created'); await load(true); }); };
  const delChannel = (id) => { if (!confirm('Delete channel?')) return; run(`del-channel-${id}`, async () => { await api(`/admin/payment-channels/${id}`, { method: 'DELETE' }); setMsg('Channel deleted'); await load(true); }); };
  const setSlipStatus = (id, status) => run(`slip-${id}`, async () => { await api(`/admin/payment-slips/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); setMsg('Payment slip updated'); await load(true); });

  const emptyCarForm = { title: '', description: '', image_path: '', link_url: '', sort_order: 0, is_active: 1 };
  const startEditCarousel = (c) => {
    setEditingCarouselId(c.id);
    setCarForm({ title: c.title || '', description: c.description || '', image_path: c.image_path || '', link_url: c.link_url || '', sort_order: c.sort_order ?? 0, is_active: c.is_active ? 1 : 0 });
    setMsg(''); setErr('');
  };
  const cancelEditCarousel = () => { setEditingCarouselId(null); setCarForm(emptyCarForm); };
  const saveCarousel = (e) => {
    e.preventDefault();
    run('save-carousel', async () => {
      const payload = { ...carForm, sort_order: Number(carForm.sort_order || 0), is_active: carForm.is_active ? 1 : 0 };
      if (editingCarouselId) {
        await api(`/admin/carousel/${editingCarouselId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMsg('Carousel item updated');
        cancelEditCarousel();
      } else {
        await api('/admin/carousel', { method: 'POST', body: JSON.stringify(payload) });
        setCarForm(emptyCarForm);
        setMsg('Carousel item created');
      }
      await load(true);
    });
  };
  const delCarousel = (id) => { if (!confirm('Delete carousel item?')) return; run(`del-carousel-${id}`, async () => { await api(`/admin/carousel/${id}`, { method: 'DELETE' }); if (editingCarouselId === id) cancelEditCarousel(); setMsg('Carousel item deleted'); await load(true); }); };
  const saveSocial = (e) => { e.preventDefault(); run('save-social', async () => { await api('/admin/social-links', { method: 'POST', body: JSON.stringify(socForm) }); setSocForm({ name: '', url: '', icon: '', is_active: 1, sort_order: 0 }); setMsg('Social link created'); await load(true); }); };
  const delSocial = (id) => { if (!confirm('Delete social link?')) return; run(`del-social-${id}`, async () => { await api(`/admin/social-links/${id}`, { method: 'DELETE' }); setMsg('Social link deleted'); await load(true); }); };
  const saveSupport = (e) => { e.preventDefault(); run('save-support', async () => { await api('/admin/support-links', { method: 'POST', body: JSON.stringify(supForm) }); setSupForm({ name: '', url: '', description: '', icon: '', is_active: 1, sort_order: 0 }); setMsg('Support link created'); await load(true); }); };
  const delSupport = (id) => { if (!confirm('Delete support link?')) return; run(`del-support-${id}`, async () => { await api(`/admin/support-links/${id}`, { method: 'DELETE' }); setMsg('Support link deleted'); await load(true); }); };
  const saveSetting = (e) => { e.preventDefault(); run('save-setting', async () => { await api(`/admin/settings/${encodeURIComponent(setForm.key)}`, { method: 'PUT', body: JSON.stringify({ value: setForm.value, description: setForm.description }) }); setSetForm({ key: '', value: '', description: '' }); setMsg('Setting saved'); await load(true); }); };

  if (!user) {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <span className="admin-gate-mark"><AdminIcon name="alert" /></span>
          <h1>Admin console</h1>
          <p>Please sign in with an administrator account to continue.</p>
          <Link className="btn" to="/login">Go to login</Link>
        </div>
      </div>
    );
  }
  if (user.role !== 'admin') {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <span className="admin-gate-mark"><AdminIcon name="alert" /></span>
          <h1>Restricted area</h1>
          <p>This console is only available to administrators.</p>
          <Link className="btn" to="/">Back to the store</Link>
        </div>
      </div>
    );
  }

  const meta = TITLES[tab] || TITLES.dashboard;
  const stats = [
    { key: 'users', label: 'Users', icon: 'users', value: counts?.users, tab: 'users' },
    { key: 'products', label: 'Products', icon: 'products', value: counts?.products, tab: 'products' },
    { key: 'orders', label: 'Orders', icon: 'orders', value: counts?.orders, tab: 'orders' },
    { key: 'live_streams', label: 'Live streams', icon: 'live_streams', value: counts?.live_streams, tab: 'dashboard' },
  ];

  return (
    <div className={`admin-shell ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark"><AdminIcon name="store" /></span>
          <div>
            <strong>BSDO</strong>
            <span>ADMIN CONSOLE</span>
          </div>
        </div>

        <nav className="admin-nav">
          {NAV_GROUPS.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              <span className="admin-nav-label">{group.label}</span>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`admin-nav-item ${tab === item.key ? 'active' : ''}`}
                  onClick={() => go(item.key)}
                >
                  <span className="admin-nav-icon"><AdminIcon name={item.icon} /></span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link className="admin-store-link" to="/?browse=1"><AdminIcon name="store" /> View storefront</Link>
          <div className="admin-user">
            <span className="admin-avatar">{(user.first_name || 'A').charAt(0)}{(user.last_name || '').charAt(0)}</span>
            <div>
              <strong>{user.first_name} {user.last_name}</strong>
              <span>Administrator</span>
            </div>
          </div>
          <button className="admin-logout" type="button" onClick={async () => { await logout(); nav('/login'); }}>Sign out</button>
        </div>
      </aside>

      {sidebarOpen && <button className="admin-overlay" type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu" type="button" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={sidebarOpen}><AdminIcon name={sidebarOpen ? 'close' : 'menu'} /></button>
          <div className="admin-heading">
            <span className="admin-eyebrow">BSDO / Admin</span>
            <h1>{meta.title}</h1>
            <p>{meta.subtitle}</p>
          </div>
          <div className="admin-topbar-actions">
            {(loading || refreshing || busyKey) && <span className="admin-refresh" role="status" aria-label="Working"><Spinner size={15} /></span>}
            <Link className="admin-top-link" to="/?browse=1"><AdminIcon name="external" /> Storefront</Link>
            <span className="admin-pill">admin</span>
          </div>
        </header>

        <div className="admin-content">
          {msg && <p className="admin-flash ok">{msg}</p>}
          {err && <p className="admin-flash bad">{err}</p>}

          {loading ? (
            <>
              <LoadingState compact text={`Loading ${meta.title.toLowerCase()}…`} tone="admin" />
              {tab === 'dashboard' ? <SkeletonCards count={4} tone="admin" /> : <SkeletonTable rows={5} cols={SKELETON_COLS[tab] || 5} tone="admin" />}
            </>
          ) : (<>
          {tab === 'dashboard' && (
            <>
              <div className="admin-stats">
                {stats.map((s) => (
                  <button key={s.key} type="button" className="admin-stat" onClick={() => go(s.tab)}>
                    <span className="admin-stat-icon"><AdminIcon name={s.icon} /></span>
                    <span className="admin-stat-value">{s.value == null ? '\u2014' : Number(s.value).toLocaleString()}</span>
                    <span className="admin-stat-label">{s.label}</span>
                  </button>
                ))}
              </div>

              <div className="admin-grid">
                <section className="admin-panel">
                  <div className="admin-panel-head"><h2>Needs attention</h2></div>
                  <div className="admin-quick">
                    <button type="button" onClick={() => go('withdrawals')}><span><AdminIcon name="withdrawals" /></span><strong>Withdrawals</strong><small>Approve seller payouts</small></button>
                    <button type="button" onClick={() => go('slips')}><span><AdminIcon name="slips" /></span><strong>Payment slips</strong><small>Verify payment evidence</small></button>
                    <button type="button" onClick={() => go('orders')}><span><AdminIcon name="orders" /></span><strong>Orders</strong><small>Update order status</small></button>
                    <button type="button" onClick={() => go('users')}><span><AdminIcon name="users" /></span><strong>Users</strong><small>Manage account access</small></button>
                  </div>
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head"><h2>Quick setup</h2></div>
                  <div className="admin-quick">
                    <button type="button" onClick={() => go('categories')}><span><AdminIcon name="categories" /></span><strong>Categories</strong><small>Shape the catalog</small></button>
                    <button type="button" onClick={() => go('channels')}><span><AdminIcon name="channels" /></span><strong>Payment channels</strong><small>Add payout accounts</small></button>
                    <button type="button" onClick={() => go('carousel')}><span><AdminIcon name="carousel" /></span><strong>Carousel</strong><small>Feature products</small></button>
                    <button type="button" onClick={() => go('settings')}><span><AdminIcon name="settings" /></span><strong>Settings</strong><small>Store configuration</small></button>
                  </div>
                </section>
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>{editingUserId ? 'Edit user' : 'Select a user'}</h2>{editingUserId && <button type="button" className="btn secondary" onClick={cancelEditUser}>Cancel</button>}</div>
                {!editingUserId ? (
                  <p className="muted">Choose a user from the list to edit their profile, role, status, or reset their password, or change status directly in the table.</p>
                ) : (
                  <form className="form admin-form" onSubmit={saveUser}>
                    <div className="two">
                      <label>First name<input value={userForm.first_name} onChange={e => setUserForm({ ...userForm, first_name: e.target.value })} required /></label>
                      <label>Last name<input value={userForm.last_name} onChange={e => setUserForm({ ...userForm, last_name: e.target.value })} required /></label>
                    </div>
                    <label>Email<input type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} required /></label>
                    <div className="two">
                      <label>Phone<input value={userForm.phone} onChange={e => setUserForm({ ...userForm, phone: e.target.value })} /></label>
                      <label>Account number<input value={userForm.account_number} onChange={e => setUserForm({ ...userForm, account_number: e.target.value })} /></label>
                    </div>
                    <div className="two">
                      <label>Role<select value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}><option value="client">client</option><option value="seller">seller</option><option value="admin">admin</option></select></label>
                      <label>Status<select value={userForm.status} onChange={e => setUserForm({ ...userForm, status: e.target.value })}><option value="active">active</option><option value="inactive">inactive</option><option value="pending">pending</option></select></label>
                    </div>
                    <label>Store name<input value={userForm.store_name} onChange={e => setUserForm({ ...userForm, store_name: e.target.value })} /></label>
                    <label>Business type<input value={userForm.business_type} onChange={e => setUserForm({ ...userForm, business_type: e.target.value })} /></label>
                    <label>New password <span className="muted small">(leave blank to keep current)</span><input type="password" autoComplete="new-password" placeholder="At least 6 characters" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} /></label>
                    <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-user', 'Save user', 'Saving…')}</button>
                  </form>
                )}
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head"><h2>All users</h2><span>{users.length} total</span></div>
                <div className="form admin-form" style={{marginBottom:12}}>
                  <label>Search<input placeholder="Name, email, phone, role..." value={userQuery} onChange={e => setUserQuery(e.target.value)} /></label>
                </div>
                <table className="table admin-table">
                  <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{users
                    .filter(u => {
                      const q = userQuery.trim().toLowerCase();
                      return !q || [u.first_name, u.last_name, `${u.first_name || ''} ${u.last_name || ''}`, u.email, u.phone, u.role, u.status].some(v => String(v || '').toLowerCase().includes(q));
                    })
                    .map(u => (<tr key={u.id} style={editingUserId === u.id ? { outline: '2px solid #2f6b4f' } : undefined}>
                      <td>{u.id}</td>
                      <td>{u.first_name} {u.last_name}<div className="muted small">{u.store_name || ''}</div></td>
                      <td>{u.email}<div className="muted small">{u.phone || ''}</div></td>
                      <td><span className="admin-tag">{u.role}</span></td>
                      <td>{busyKey === `user-status-${u.id}` && <Spinner size={13} />}<select value={u.status} disabled={!!busyKey} onChange={e => setUserStatus(u.id, e.target.value)}><option>active</option><option>inactive</option><option>pending</option></select></td>
                      <td><button type="button" className="btn secondary" disabled={!!busyKey} onClick={() => startEditUser(u)}>Edit</button></td>
                    </tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'products' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>{editingProductId ? 'Edit product' : 'Select a product'}</h2>{editingProductId && <button type="button" className="btn secondary" onClick={cancelEditProduct}>Cancel</button>}</div>
                {!editingProductId ? (
                  <p className="muted">Choose a product from the list to edit its details, or change status/delete directly from the table.</p>
                ) : (
                  <form className="form admin-form" onSubmit={saveProduct}>
                    <label>Name<input value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} required /></label>
                    <label>Description<textarea value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} rows={3} /></label>
                    <label>Image URL<input value={productForm.image_url} onChange={e => setProductForm({ ...productForm, image_url: e.target.value })} /></label>
                    <div className="two">
                      <label>Price (RWF)<input type="number" min="0" step="0.01" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} required /></label>
                      <label>Stock<input type="number" min="0" step="1" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: e.target.value })} /></label>
                    </div>
                    <div className="two">
                      <label>Status<select value={productForm.status} onChange={e => setProductForm({ ...productForm, status: e.target.value })}><option value="active">active</option><option value="inactive">inactive</option><option value="draft">draft</option><option value="sold">sold</option></select></label>
                      <label>Category<select value={productForm.category_id} onChange={e => setProductForm({ ...productForm, category_id: e.target.value })}><option value="">Uncategorized</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                    </div>
                    <div className="two">
                      <label>City<input value={productForm.city} onChange={e => setProductForm({ ...productForm, city: e.target.value })} /></label>
                      <label>Country<input value={productForm.country} onChange={e => setProductForm({ ...productForm, country: e.target.value })} /></label>
                    </div>
                    <label className="admin-check"><input type="checkbox" checked={!!Number(productForm.is_rental)} onChange={e => setProductForm({ ...productForm, is_rental: e.target.checked ? 1 : 0 })} /><span>Rental product</span></label>
                    <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-product', 'Save product', 'Saving…')}</button>
                  </form>
                )}
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head"><h2>All products</h2><span>{products.length} total</span></div>
                <div className="form admin-form" style={{marginBottom:12}}>
                  <div className="two">
                    <label>Search<input placeholder="Name, seller, category..." value={productQuery} onChange={e => setProductQuery(e.target.value)} /></label>
                    <label>Status<select value={productStatusFilter} onChange={e => setProductStatusFilter(e.target.value)}><option value="all">all</option><option value="active">active</option><option value="inactive">inactive</option><option value="draft">draft</option><option value="sold">sold</option></select></label>
                  </div>
                </div>
                <table className="table admin-table">
                  <thead><tr><th>ID</th><th>Product</th><th>Seller</th><th>Price</th><th>Stock</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{products
                    .filter(p => {
                      const q = productQuery.trim().toLowerCase();
                      const matchesQ = !q || [p.name, p.seller_first_name, p.seller_last_name, p.seller_email, p.store_name, p.category_name].some(v => String(v || '').toLowerCase().includes(q));
                      const matchesStatus = productStatusFilter === 'all' || p.status === productStatusFilter;
                      return matchesQ && matchesStatus;
                    })
                    .map(p => (
                    <tr key={p.id} style={editingProductId === p.id ? { outline: '2px solid #2f6b4f' } : undefined}>
                      <td>{p.id}</td>
                      <td>
                        <div style={{display:'flex', gap:8, alignItems:'center'}}>
                          {p.image_url ? <img src={assetUrl(p.image_url)} alt="" style={{width:36,height:36,objectFit:'cover',borderRadius:6,background:'#f3f3f3'}} /> : <span style={{width:36,height:36,borderRadius:6,background:'#f3f3f3',display:'inline-block'}} />}
                          <div>
                            <div>{p.name}</div>
                            <div className="muted small">{p.category_name || 'Uncategorized'}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.store_name || ((p.seller_first_name || '') + ' ' + (p.seller_last_name || '')).trim() || '-'}<div className="muted small">{p.seller_email || ''}</div></td>
                      <td>{Number(p.price).toLocaleString()}</td>
                      <td>{p.stock}</td>
                      <td>{busyKey === `product-status-${p.id}` && <Spinner size={13} />}<select value={p.status || 'active'} disabled={!!busyKey} onChange={e => setProductStatus(p.id, e.target.value)}><option value="active">active</option><option value="inactive">inactive</option><option value="draft">draft</option><option value="sold">sold</option></select></td>
                      <td style={{display:'flex', gap:6, flexWrap:'wrap'}}>
                        <button type="button" className="btn secondary" disabled={!!busyKey} onClick={() => startEditProduct(p)}>Edit</button>
                        <button type="button" className="btn secondary" disabled={!!busyKey} onClick={() => delProduct(p.id)}>{busyBtn(`del-product-${p.id}`, 'Delete', 'Deleting…')}</button>
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'orders' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>All orders</h2><span>{orders.length} total</span></div>
              <table className="table admin-table">
                <thead><tr><th>ID</th><th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>{orders.map(o => (<tr key={o.id}><td>{o.id}</td><td>{o.order_number}</td><td>{o.first_name} {o.last_name}<div className="muted small">{o.email}</div></td><td>{Number(o.total_amount).toLocaleString()}</td>
                  <td>{busyKey === `order-status-${o.id}` && <Spinner size={13} />}<select value={o.status} disabled={!!busyKey} onChange={e => setOrderStatus(o.id, e.target.value)}>{['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'completed'].map(s => <option key={s}>{s}</option>)}</select></td>
                  <td>{new Date(o.created_at).toLocaleString()}</td></tr>))}</tbody>
              </table>
            </section>
          )}

          {tab === 'categories' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Add category</h2></div>
                <form className="form admin-form" onSubmit={saveCat}>
                  <label>Name<input value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} required /></label>
                  <label>Status<select value={catForm.status} onChange={e => setCatForm({ ...catForm, status: e.target.value })}><option>active</option><option>inactive</option></select></label>
                  <label>Description<input value={catForm.description} onChange={e => setCatForm({ ...catForm, description: e.target.value })} /></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-cat', 'Create category', 'Creating…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Categories</h2><span>{cats.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>Status</th><th>Description</th><th></th></tr></thead>
                  <tbody>{cats.map(c => (<tr key={c.id}><td>{c.id}</td><td>{c.name}</td><td>{c.status}</td><td>{c.description}</td><td><button className="btn secondary" disabled={!!busyKey} onClick={() => delCat(c.id)}>{busyBtn(`del-cat-${c.id}`, 'Delete', 'Deleting…')}</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'withdrawals' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>Withdrawal requests</h2><span>{withdrawals.length} total</span></div>
              <table className="table admin-table"><thead><tr><th>ID</th><th>Seller</th><th>Amount</th><th>Method</th><th>Details</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>{withdrawals.map(w => (<tr key={w.id}><td>{w.id}</td><td>{w.first_name} {w.last_name}<div className="muted small">{w.email}</div></td><td>{Number(w.amount).toLocaleString()}</td><td>{w.payment_method}</td><td className="small">{w.payment_details}</td><td><span className="admin-tag">{w.status}</span></td>
                  <td>{busyKey === `withdrawal-${w.id}` && <Spinner size={13} />}<select value={w.status} disabled={!!busyKey} onChange={e => updateWithdrawal(w.id, e.target.value)}><option>pending</option><option>approved</option><option>rejected</option></select></td></tr>))}</tbody>
              </table>
            </section>
          )}

          {tab === 'channels' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Add payment channel</h2></div>
                <form className="form admin-form" onSubmit={saveChannel}>
                  <div className="two"><label>Name<input value={chForm.name} onChange={e => setChForm({ ...chForm, name: e.target.value })} required /></label>
                    <label>Type<select value={chForm.type} onChange={e => setChForm({ ...chForm, type: e.target.value })}><option value="mobile_money">mobile_money</option><option value="bank">bank</option><option value="paypal">paypal</option><option value="other">other</option></select></label></div>
                  <div className="two"><label>Account name<input value={chForm.account_name} onChange={e => setChForm({ ...chForm, account_name: e.target.value })} /></label><label>Account number<input value={chForm.account_number} onChange={e => setChForm({ ...chForm, account_number: e.target.value })} /></label></div>
                  <label>Details<input value={chForm.details} onChange={e => setChForm({ ...chForm, details: e.target.value })} /></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-channel', 'Create channel', 'Creating…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Channels</h2><span>{channels.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>Type</th><th>Account</th><th>Active</th><th></th></tr></thead>
                  <tbody>{channels.map(c => (<tr key={c.id}><td>{c.id}</td><td>{c.name}</td><td>{c.type}</td><td>{c.account_name} {c.account_number}</td><td>{String(!!c.is_active)}</td><td><button className="btn secondary" disabled={!!busyKey} onClick={() => delChannel(c.id)}>{busyBtn(`del-channel-${c.id}`, 'Delete', 'Deleting…')}</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'slips' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>Payment slips</h2><span>{slips.length} total</span></div>
              <table className="table admin-table"><thead><tr><th>ID</th><th>Product</th><th>Seller</th><th>Amount</th><th>Slip</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>{slips.map(s => (<tr key={s.id}><td>{s.id}</td><td>{s.product_name || s.product_id}</td><td>{s.first_name} {s.last_name}</td><td>{Number(s.amount).toLocaleString()}</td>
                  <td>{s.slip_path ? <a href={slipUrl(s.slip_path)} target="_blank" rel="noreferrer">View</a> : <span className="muted">-</span>}</td><td><span className="admin-tag">{s.status}</span></td>
                  <td>{busyKey === `slip-${s.id}` && <Spinner size={13} />}<select value={s.status} disabled={!!busyKey} onChange={e => setSlipStatus(s.id, e.target.value)}><option>pending</option><option>verified</option><option>rejected</option></select></td></tr>))}</tbody>
              </table>
            </section>
          )}

          {tab === 'carousel' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>{editingCarouselId ? 'Edit carousel item' : 'Add carousel item'}</h2>{editingCarouselId && <button type="button" className="btn secondary" onClick={cancelEditCarousel}>Cancel</button>}</div>
                <form className="form admin-form" onSubmit={saveCarousel}>
                  <label>Title<input value={carForm.title} onChange={e => setCarForm({ ...carForm, title: e.target.value })} required /></label>
                  <label>Image URL<input value={carForm.image_path} onChange={e => setCarForm({ ...carForm, image_path: e.target.value })} /></label>
                  <div className="two"><label>Link URL<input value={carForm.link_url} onChange={e => setCarForm({ ...carForm, link_url: e.target.value })} /></label><label>Sort order<input type="number" value={carForm.sort_order} onChange={e => setCarForm({ ...carForm, sort_order: e.target.value })} /></label></div>
                  <label>Description<input value={carForm.description} onChange={e => setCarForm({ ...carForm, description: e.target.value })} /></label>
                  <label className="admin-check"><input type="checkbox" checked={!!Number(carForm.is_active)} onChange={e => setCarForm({ ...carForm, is_active: e.target.checked ? 1 : 0 })} /><span>Active</span></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-carousel', editingCarouselId ? 'Save changes' : 'Create carousel item', editingCarouselId ? 'Saving…' : 'Creating…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Carousel items</h2><span>{carousel.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Title</th><th>Image</th><th>Link</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{carousel.map(c => (<tr key={c.id} style={editingCarouselId === c.id ? { outline: '2px solid #2f6b4f' } : undefined}><td>{c.id}</td><td>{c.title}</td><td className="small">{c.image_path}</td><td className="small">{c.link_url}</td><td>{c.sort_order}</td><td>{String(!!c.is_active)}</td><td className="admin-row-actions"><button type="button" className="btn secondary" disabled={!!busyKey} onClick={() => startEditCarousel(c)}>Edit</button><button type="button" className="btn secondary" disabled={!!busyKey} onClick={() => delCarousel(c.id)}>{busyBtn(`del-carousel-${c.id}`, 'Delete', 'Deleting…')}</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'social' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Add social link</h2></div>
                <form className="form admin-form" onSubmit={saveSocial}>
                  <label>Name<input value={socForm.name} onChange={e => setSocForm({ ...socForm, name: e.target.value })} required /></label>
                  <label>URL<input value={socForm.url} onChange={e => setSocForm({ ...socForm, url: e.target.value })} required /></label>
                  <div className="two"><label>Icon<input value={socForm.icon} onChange={e => setSocForm({ ...socForm, icon: e.target.value })} /></label><label>Sort order<input type="number" value={socForm.sort_order} onChange={e => setSocForm({ ...socForm, sort_order: e.target.value })} /></label></div>
                  <label className="admin-check"><input type="checkbox" checked={!!Number(socForm.is_active)} onChange={e => setSocForm({ ...socForm, is_active: e.target.checked ? 1 : 0 })} /><span>Active</span></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-social', 'Create social link', 'Creating…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Social links</h2><span>{social.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>URL</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{social.map(s => (<tr key={s.id}><td>{s.id}</td><td>{s.name}</td><td className="small">{s.url}</td><td>{s.sort_order}</td><td>{String(!!s.is_active)}</td><td><button className="btn secondary" disabled={!!busyKey} onClick={() => delSocial(s.id)}>{busyBtn(`del-social-${s.id}`, 'Delete', 'Deleting…')}</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'support' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Add support link</h2></div>
                <form className="form admin-form" onSubmit={saveSupport}>
                  <label>Name<input value={supForm.name} onChange={e => setSupForm({ ...supForm, name: e.target.value })} required /></label>
                  <label>URL<input value={supForm.url} onChange={e => setSupForm({ ...supForm, url: e.target.value })} required /></label>
                  <label>Description<input value={supForm.description} onChange={e => setSupForm({ ...supForm, description: e.target.value })} /></label>
                  <div className="two"><label>Icon<input value={supForm.icon} onChange={e => setSupForm({ ...supForm, icon: e.target.value })} /></label><label>Sort order<input type="number" value={supForm.sort_order} onChange={e => setSupForm({ ...supForm, sort_order: e.target.value })} /></label></div>
                  <label className="admin-check"><input type="checkbox" checked={!!Number(supForm.is_active)} onChange={e => setSupForm({ ...supForm, is_active: e.target.checked ? 1 : 0 })} /><span>Active</span></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-support', 'Create support link', 'Creating…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Support links</h2><span>{support.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>URL</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{support.map(s => (<tr key={s.id}><td>{s.id}</td><td>{s.name}</td><td className="small">{s.url}</td><td>{s.sort_order}</td><td>{String(!!s.is_active)}</td><td><button className="btn secondary" disabled={!!busyKey} onClick={() => delSupport(s.id)}>{busyBtn(`del-support-${s.id}`, 'Delete', 'Deleting…')}</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'settings' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Set a setting</h2></div>
                <form className="form admin-form" onSubmit={saveSetting}>
                  <label>Key<input value={setForm.key} onChange={e => setSetForm({ ...setForm, key: e.target.value })} required /></label>
                  <label>Value<input value={setForm.value} onChange={e => setSetForm({ ...setForm, value: e.target.value })} /></label>
                  <label>Description<input value={setForm.description} onChange={e => setSetForm({ ...setForm, description: e.target.value })} /></label>
                  <button className="btn" type="submit" disabled={!!busyKey}>{busyBtn('save-setting', 'Save setting', 'Saving…')}</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Settings</h2><span>{settings.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>Key</th><th>Value</th><th>Description</th></tr></thead>
                  <tbody>{settings.map(s => (<tr key={s.setting_key}><td>{s.setting_key}</td><td className="small">{String(s.setting_value ?? '')}</td><td className="small">{s.description}</td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}
          </>)}
        </div>
      </div>
    </div>
  );
}
