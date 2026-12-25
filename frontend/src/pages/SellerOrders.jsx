import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingState, Spinner, SkeletonTable } from '../components/Loading';

export default function SellerOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState(null);

  const load = async () => {
    try { setOrders((await api('/seller/orders')).data.orders || []); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (user) load(); }, [user]);

  const setStatus = async (orderId, status) => {
    setErr(''); setMsg('');
    setBusyOrder(orderId);
    try { await api(`/orders/${orderId}/status`, { method:'PUT', body: JSON.stringify({ status }) }); setMsg('Status updated'); await load(); }
    catch (e) { setErr(e.message); }
    finally { setBusyOrder(null); }
  };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      {msg && <p className="msg">{msg}</p>}
      {err && <p className="error">{err}</p>}
      {loading ? <><LoadingState compact text="Loading orders…" tone="seller" /><SkeletonTable rows={4} cols={6} tone="seller" /></> : <table className="table">
        <thead><tr><th>Order #</th><th>Product</th><th>Qty</th><th>Price</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>
          {orders.map(o => (
            <tr key={o.id}>
              <td>{o.order_number}</td>
              <td>{o.product_name}</td>
              <td>{o.quantity}</td>
              <td>{Number(o.price).toLocaleString()}</td>
              <td>
                {busyOrder === o.order_id && <Spinner size={13} />}<select value={o.order_status} disabled={!!busyOrder} onChange={e=>setStatus(o.order_id, e.target.value)}>
                  {['pending','processing','shipped','delivered','cancelled','completed'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
              <td>{new Date(o.order_date).toLocaleString()}</td>
            </tr>
          ))}
          {!orders.length && <tr><td colSpan="6" className="muted">No orders yet.</td></tr>}
        </tbody>
      </table>}
    </div>
  );
}
