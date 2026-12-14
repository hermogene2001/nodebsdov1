import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');
const ORIGIN = API_BASE.replace(/\/api\/?$/, '');
const slipUrl = (p) => !p ? '#' : (/^https?:/i.test(p) ? p : `${ORIGIN}/${String(p).replace(/^\/+/, '')}`);

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', icon: '◈' }],
  },
  {
    label: 'Marketplace',
    items: [
      { key: 'users', label: 'Users', icon: '◉' },
      { key: 'orders', label: 'Orders', icon: '▣' },
      { key: 'categories', label: 'Categories', icon: '▤' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { key: 'withdrawals', label: 'Withdrawals', icon: '⇩' },
      { key: 'channels', label: 'Payment channels', icon: '▥' },
      { key: 'slips', label: 'Payment slips', icon: '▦' },
    ],
  },
  {
    label: 'Content',
    items: [
      { key: 'carousel', label: 'Carousel', icon: '▧' },
      { key: 'social', label: 'Social links', icon: '◎' },
      { key: 'support', label: 'Support links', icon: '☎' },
      { key: 'settings', label: 'Settings', icon: '⚙' },
    ],
  },
];

const TITLES = {
  dashboard: { title: 'Command center', subtitle: 'A live overview of the BSDO marketplace.' },
  users: { title: 'Users', subtitle: 'Review accounts and control access.' },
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
  const [orders, setOrders] = useState([]);
  const [cats, setCats] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [channels, setChannels] = useState([]);
  const [slips, setSlips] = useState([]);
  const [carousel, setCarousel] = useState([]);
  const [social, setSocial] = useState([]);
  const [support, setSupport] = useState([]);
  const [settings, setSettings] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [catForm, setCatForm] = useState({ name: '', description: '', status: 'active' });
  const [chForm, setChForm] = useState({ name: '', type: 'mobile_money', details: '', account_name: '', account_number: '', is_active: 1 });
  const [carForm, setCarForm] = useState({ title: '', description: '', image_path: '', link_url: '', sort_order: 0, is_active: 1 });
  const [socForm, setSocForm] = useState({ name: '', url: '', icon: '', is_active: 1, sort_order: 0 });
  const [supForm, setSupForm] = useState({ name: '', url: '', description: '', icon: '', is_active: 1, sort_order: 0 });
  const [setForm, setSetForm] = useState({ key: '', value: '', description: '' });

  const load = async () => {
    setErr('');
    try {
      if (tab === 'dashboard') setCounts((await api('/admin/dashboard')).data?.counts || null);
      if (tab === 'users') setUsers((await api('/admin/users')).data.users || []);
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
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, tab]);

  const go = (key) => { setTab(key); setSidebarOpen(false); setMsg(''); setErr(''); };

  const setUserStatus = async (id, status) => { await api(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); load(); };
  const setOrderStatus = async (id, status) => { await api(`/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); load(); };
  const saveCat = async (e) => { e.preventDefault(); try { await api('/categories', { method: 'POST', body: JSON.stringify(catForm) }); setCatForm({ name: '', description: '', status: 'active' }); setMsg('Category created'); load(); } catch (e) { setErr(e.message); } };
  const delCat = async (id) => { if (!confirm('Delete category?')) return; await api(`/categories/${id}`, { method: 'DELETE' }); load(); };

  const updateWithdrawal = async (id, status) => { await api('/admin/withdrawals/update', { method: 'POST', body: JSON.stringify({ id, status }) }); load(); };
  const saveChannel = async (e) => { e.preventDefault(); await api('/admin/payment-channels', { method: 'POST', body: JSON.stringify(chForm) }); setChForm({ name: '', type: 'mobile_money', details: '', account_name: '', account_number: '', is_active: 1 }); load(); };
  const delChannel = async (id) => { if (!confirm('Delete channel?')) return; await api(`/admin/payment-channels/${id}`, { method: 'DELETE' }); load(); };
  const setSlipStatus = async (id, status) => { await api(`/admin/payment-slips/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); load(); };

  const saveCarousel = async (e) => { e.preventDefault(); try { await api('/admin/carousel', { method: 'POST', body: JSON.stringify(carForm) }); setCarForm({ title: '', description: '', image_path: '', link_url: '', sort_order: 0, is_active: 1 }); setMsg('Carousel item created'); load(); } catch (e) { setErr(e.message); } };
  const delCarousel = async (id) => { if (!confirm('Delete carousel item?')) return; await api(`/admin/carousel/${id}`, { method: 'DELETE' }); load(); };
  const saveSocial = async (e) => { e.preventDefault(); try { await api('/admin/social-links', { method: 'POST', body: JSON.stringify(socForm) }); setSocForm({ name: '', url: '', icon: '', is_active: 1, sort_order: 0 }); setMsg('Social link created'); load(); } catch (e) { setErr(e.message); } };
  const delSocial = async (id) => { if (!confirm('Delete social link?')) return; await api(`/admin/social-links/${id}`, { method: 'DELETE' }); load(); };
  const saveSupport = async (e) => { e.preventDefault(); try { await api('/admin/support-links', { method: 'POST', body: JSON.stringify(supForm) }); setSupForm({ name: '', url: '', description: '', icon: '', is_active: 1, sort_order: 0 }); setMsg('Support link created'); load(); } catch (e) { setErr(e.message); } };
  const delSupport = async (id) => { if (!confirm('Delete support link?')) return; await api(`/admin/support-links/${id}`, { method: 'DELETE' }); load(); };
  const saveSetting = async (e) => { e.preventDefault(); try { await api(`/admin/settings/${encodeURIComponent(setForm.key)}`, { method: 'PUT', body: JSON.stringify({ value: setForm.value, description: setForm.description }) }); setSetForm({ key: '', value: '', description: '' }); setMsg('Setting saved'); load(); } catch (e) { setErr(e.message); } };

  if (!user) {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <span className="admin-gate-mark">◈</span>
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
          <span className="admin-gate-mark">⛔</span>
          <h1>Restricted area</h1>
          <p>This console is only available to administrators.</p>
          <Link className="btn" to="/">Back to the store</Link>
        </div>
      </div>
    );
  }

  const meta = TITLES[tab] || TITLES.dashboard;
  const stats = [
    { key: 'users', label: 'Users', icon: '◉', value: counts?.users, tab: 'users' },
    { key: 'products', label: 'Products', icon: '▤', value: counts?.products, tab: 'categories' },
    { key: 'orders', label: 'Orders', icon: '▣', value: counts?.orders, tab: 'orders' },
    { key: 'live_streams', label: 'Live streams', icon: '◉', value: counts?.live_streams, tab: 'dashboard' },
  ];

  return (
    <div className={`admin-shell ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">◈</span>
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
                  <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link className="admin-store-link" to="/?browse=1">← View storefront</Link>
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
          <button className="admin-menu" type="button" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle menu">☰</button>
          <div className="admin-heading">
            <span className="admin-eyebrow">BSDO / Admin</span>
            <h1>{meta.title}</h1>
            <p>{meta.subtitle}</p>
          </div>
          <div className="admin-topbar-actions">
            <Link className="admin-top-link" to="/?browse=1">Storefront ↗</Link>
            <span className="admin-pill">admin</span>
          </div>
        </header>

        <div className="admin-content">
          {msg && <p className="admin-flash ok">{msg}</p>}
          {err && <p className="admin-flash bad">{err}</p>}

          {tab === 'dashboard' && (
            <>
              <div className="admin-stats">
                {stats.map((s) => (
                  <button key={s.key} type="button" className="admin-stat" onClick={() => go(s.tab)}>
                    <span className="admin-stat-icon" aria-hidden="true">{s.icon}</span>
                    <span className="admin-stat-value">{s.value == null ? '—' : Number(s.value).toLocaleString()}</span>
                    <span className="admin-stat-label">{s.label}</span>
                  </button>
                ))}
              </div>

              <div className="admin-grid">
                <section className="admin-panel">
                  <div className="admin-panel-head"><h2>Needs attention</h2></div>
                  <div className="admin-quick">
                    <button type="button" onClick={() => go('withdrawals')}><span>⇩</span><strong>Withdrawals</strong><small>Approve seller payouts</small></button>
                    <button type="button" onClick={() => go('slips')}><span>▦</span><strong>Payment slips</strong><small>Verify payment evidence</small></button>
                    <button type="button" onClick={() => go('orders')}><span>▣</span><strong>Orders</strong><small>Update order status</small></button>
                    <button type="button" onClick={() => go('users')}><span>◉</span><strong>Users</strong><small>Manage account access</small></button>
                  </div>
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-head"><h2>Quick setup</h2></div>
                  <div className="admin-quick">
                    <button type="button" onClick={() => go('categories')}><span>▤</span><strong>Categories</strong><small>Shape the catalog</small></button>
                    <button type="button" onClick={() => go('channels')}><span>▥</span><strong>Payment channels</strong><small>Add payout accounts</small></button>
                    <button type="button" onClick={() => go('carousel')}><span>▧</span><strong>Carousel</strong><small>Feature products</small></button>
                    <button type="button" onClick={() => go('settings')}><span>⚙</span><strong>Settings</strong><small>Store configuration</small></button>
                  </div>
                </section>
              </div>
            </>
          )}

          {tab === 'users' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>All users</h2><span>{users.length} total</span></div>
              <table className="table admin-table">
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>{users.map(u => (<tr key={u.id}><td>{u.id}</td><td>{u.first_name} {u.last_name}</td><td>{u.email}</td><td><span className="admin-tag">{u.role}</span></td><td>{u.status}</td>
                  <td><select value={u.status} onChange={e => setUserStatus(u.id, e.target.value)}><option>active</option><option>inactive</option><option>pending</option></select></td></tr>))}</tbody>
              </table>
            </section>
          )}

          {tab === 'orders' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>All orders</h2><span>{orders.length} total</span></div>
              <table className="table admin-table">
                <thead><tr><th>ID</th><th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>{orders.map(o => (<tr key={o.id}><td>{o.id}</td><td>{o.order_number}</td><td>{o.first_name} {o.last_name}<div className="muted small">{o.email}</div></td><td>{Number(o.total_amount).toLocaleString()}</td>
                  <td><select value={o.status} onChange={e => setOrderStatus(o.id, e.target.value)}>{['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'completed'].map(s => <option key={s}>{s}</option>)}</select></td>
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
                  <button className="btn" type="submit">Create category</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Categories</h2><span>{cats.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>Status</th><th>Description</th><th></th></tr></thead>
                  <tbody>{cats.map(c => (<tr key={c.id}><td>{c.id}</td><td>{c.name}</td><td>{c.status}</td><td>{c.description}</td><td><button className="btn secondary" onClick={() => delCat(c.id)}>Delete</button></td></tr>))}</tbody>
                </table>
              </section>
            </div>
          )}

          {tab === 'withdrawals' && (
            <section className="admin-panel">
              <div className="admin-panel-head"><h2>Withdrawal requests</h2><span>{withdrawals.length} total</span></div>
              <table className="table admin-table"><thead><tr><th>ID</th><th>Seller</th><th>Amount</th><th>Method</th><th>Details</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>{withdrawals.map(w => (<tr key={w.id}><td>{w.id}</td><td>{w.first_name} {w.last_name}<div className="muted small">{w.email}</div></td><td>{Number(w.amount).toLocaleString()}</td><td>{w.payment_method}</td><td className="small">{w.payment_details}</td><td><span className="admin-tag">{w.status}</span></td>
                  <td><select value={w.status} onChange={e => updateWithdrawal(w.id, e.target.value)}><option>pending</option><option>approved</option><option>rejected</option></select></td></tr>))}</tbody>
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
                  <button className="btn" type="submit">Create channel</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Channels</h2><span>{channels.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>Type</th><th>Account</th><th>Active</th><th></th></tr></thead>
                  <tbody>{channels.map(c => (<tr key={c.id}><td>{c.id}</td><td>{c.name}</td><td>{c.type}</td><td>{c.account_name} {c.account_number}</td><td>{String(!!c.is_active)}</td><td><button className="btn secondary" onClick={() => delChannel(c.id)}>Delete</button></td></tr>))}</tbody>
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
                  <td><select value={s.status} onChange={e => setSlipStatus(s.id, e.target.value)}><option>pending</option><option>verified</option><option>rejected</option></select></td></tr>))}</tbody>
              </table>
            </section>
          )}

          {tab === 'carousel' && (
            <div className="admin-split">
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Add carousel item</h2></div>
                <form className="form admin-form" onSubmit={saveCarousel}>
                  <label>Title<input value={carForm.title} onChange={e => setCarForm({ ...carForm, title: e.target.value })} required /></label>
                  <label>Image URL<input value={carForm.image_path} onChange={e => setCarForm({ ...carForm, image_path: e.target.value })} /></label>
                  <div className="two"><label>Link URL<input value={carForm.link_url} onChange={e => setCarForm({ ...carForm, link_url: e.target.value })} /></label><label>Sort order<input type="number" value={carForm.sort_order} onChange={e => setCarForm({ ...carForm, sort_order: e.target.value })} /></label></div>
                  <label>Description<input value={carForm.description} onChange={e => setCarForm({ ...carForm, description: e.target.value })} /></label>
                  <label className="admin-check"><input type="checkbox" checked={!!Number(carForm.is_active)} onChange={e => setCarForm({ ...carForm, is_active: e.target.checked ? 1 : 0 })} /><span>Active</span></label>
                  <button className="btn" type="submit">Create carousel item</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Carousel items</h2><span>{carousel.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Title</th><th>Image</th><th>Link</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{carousel.map(c => (<tr key={c.id}><td>{c.id}</td><td>{c.title}</td><td className="small">{c.image_path}</td><td className="small">{c.link_url}</td><td>{c.sort_order}</td><td>{String(!!c.is_active)}</td><td><button className="btn secondary" onClick={() => delCarousel(c.id)}>Delete</button></td></tr>))}</tbody>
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
                  <button className="btn" type="submit">Create social link</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Social links</h2><span>{social.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>URL</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{social.map(s => (<tr key={s.id}><td>{s.id}</td><td>{s.name}</td><td className="small">{s.url}</td><td>{s.sort_order}</td><td>{String(!!s.is_active)}</td><td><button className="btn secondary" onClick={() => delSocial(s.id)}>Delete</button></td></tr>))}</tbody>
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
                  <button className="btn" type="submit">Create support link</button>
                </form>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-head"><h2>Support links</h2><span>{support.length} total</span></div>
                <table className="table admin-table"><thead><tr><th>ID</th><th>Name</th><th>URL</th><th>Sort</th><th>Active</th><th></th></tr></thead>
                  <tbody>{support.map(s => (<tr key={s.id}><td>{s.id}</td><td>{s.name}</td><td className="small">{s.url}</td><td>{s.sort_order}</td><td>{String(!!s.is_active)}</td><td><button className="btn secondary" onClick={() => delSupport(s.id)}>Delete</button></td></tr>))}</tbody>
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
                  <button className="btn" type="submit">Save setting</button>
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
        </div>
      </div>
    </div>
  );
}
