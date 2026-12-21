import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/seller', label: 'Studio home', icon: '◈' }],
  },
  {
    label: 'Selling',
    items: [
      { to: '/seller/products', label: 'Products', icon: '▤' },
      { to: '/seller/orders', label: 'Orders', icon: '▣' },
      { to: '/seller/inquiries', label: 'Messages', icon: '✉' },
    ],
  },
  {
    label: 'Live & earnings',
    items: [
      { to: '/seller/live', label: 'Live studio', icon: '◉' },
      { to: '/seller/wallet', label: 'Wallet & payouts', icon: '◈' },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/seller/profile', label: 'My profile', icon: '☺' }],
  },
];

const TITLES = {
  '/seller': { title: 'Studio home', subtitle: 'A quick read on how your shop is doing.' },
  '/seller/products': { title: 'Products', subtitle: 'Create and maintain your listings.' },
  '/seller/orders': { title: 'Orders', subtitle: 'Follow buyer orders and update progress.' },
  '/seller/inquiries': { title: 'Messages', subtitle: 'Answer questions from interested buyers.' },
  '/seller/live': { title: 'Live studio', subtitle: 'Start a stream and invite viewers in.' },
  '/seller/wallet': { title: 'Wallet & payouts', subtitle: 'Balance, referrals, withdrawals and slips.' },
  '/seller/profile': { title: 'My profile', subtitle: 'Update your contact and store details.' },
};

export default function SellerLayout() {
  const location = useLocation();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  if (!user) {
    return (
      <div className="seller-gate">
        <div className="seller-gate-card">
          <img className="seller-gate-logo" src="/logo.jpg" alt="BSDO Sale logo" />
          <h1>Seller studio</h1>
          <p>Sign in with a seller account to manage your listings, orders and streams.</p>
          <Link className="btn" to="/login">Go to login</Link>
        </div>
      </div>
    );
  }

  if (user.role !== 'seller') {
    return (
      <div className="seller-gate">
        <div className="seller-gate-card">
          <img className="seller-gate-logo" src="/logo.jpg" alt="BSDO Sale logo" />
          <h1>Sellers only</h1>
          <p>This studio is available to seller accounts. You can still browse the marketplace.</p>
          <div className="seller-gate-actions">
            <Link className="btn" to={user.role === 'admin' ? '/admin' : '/?browse=1'}>
              {user.role === 'admin' ? 'Go to admin console' : 'Back to the marketplace'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isActive = (to) => (to === '/seller' ? location.pathname === '/seller' : location.pathname.startsWith(to));
  const meta = location.pathname.includes('/broadcast')
    ? { title: 'Broadcast studio', subtitle: 'Streaming controls for your live session.' }
    : TITLES[location.pathname] || TITLES['/seller'];
  const initials = `${(user.first_name || 'S').charAt(0)}${(user.last_name || '').charAt(0)}`.toUpperCase();

  return (
    <div className={`seller-shell${sidebarOpen ? ' seller-sidebar-open' : ''}`}>
      <aside className="seller-sidebar">
        <Link className="seller-brand" to="/seller" aria-label="BSDO Sale seller studio home">
          <img className="seller-brand-logo" src="/logo.jpg" alt="BSDO Sale logo" />
          <div>
            <strong>BSDO</strong>
            <span>SELLER STUDIO</span>
          </div>
        </Link>

        <nav className="seller-nav" aria-label="Seller navigation">
          {NAV_GROUPS.map((group) => (
            <div className="seller-nav-group" key={group.label}>
              <span className="seller-nav-label">{group.label}</span>
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  className={`seller-nav-item${isActive(item.to) ? ' active' : ''}`}
                  to={item.to}
                >
                  <span className="seller-nav-icon" aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="seller-sidebar-footer">
          <Link className="seller-store-link" to="/?browse=1">← View marketplace</Link>
          <Link className="seller-user" to="/seller/profile" aria-label="Edit my profile">
            <span className="seller-avatar">{initials}</span>
            <div>
              <strong>{user.first_name} {user.last_name}</strong>
              <span>{user.store_name || 'Seller account'}</span>
            </div>
          </Link>
          <button className="seller-logout" type="button" onClick={async () => { await logout(); nav('/login'); }}>Sign out</button>
        </div>
      </aside>

      {sidebarOpen && <button className="seller-overlay" type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

      <div className="seller-main">
        <header className="seller-topbar">
          <button className="seller-menu" type="button" aria-label="Toggle menu" onClick={() => setSidebarOpen((v) => !v)}>☰</button>
          <div className="seller-heading">
            <span className="seller-eyebrow">BSDO / Seller studio</span>
            <h1>{meta.title}</h1>
            <p>{meta.subtitle}</p>
          </div>
          <div className="seller-top-actions">
            <Link className="seller-top-link" to="/?browse=1">Marketplace ↗</Link>
            <span className="seller-pill">seller</span>
          </div>
        </header>

        <main className="seller-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
