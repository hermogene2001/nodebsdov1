import React, { useEffect, useState } from 'react';
import { api, uploadImage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SellerWallet() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [refs, setRefs] = useState([]);
  const [code, setCode] = useState('');
  const [withdrawals, setWithdrawals] = useState([]);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('mobile_money');
  const [details, setDetails] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [products, setProducts] = useState([]);
  const [slips, setSlips] = useState([]);
  const [slipForm, setSlipForm] = useState({ product_id:'', amount:'', file:null });
  const [slipBusy, setSlipBusy] = useState(false);

  const load = async () => {
    try {
      const [w, r, wd] = await Promise.all([api('/wallet/me'), api('/referrals/my'), api('/withdrawals/my')]);
      setWallet(w.data.wallet);
      setRefs(r.data.referrals || []);
      setCode(r.data.seller_code || '');
      setWithdrawals(wd.data.withdrawals || []);
      if (user?.role === 'seller') {
        const [pr, sl] = await Promise.all([api('/products/mine'), api('/payment-slips/my')]);
        setProducts(pr.data.products || []);
        setSlips(sl.data.slips || []);
      }
    } catch (e) { setErr(e.message); }
  };
  useEffect(()=>{ if(user) load(); },[user]);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try { await api('/withdrawals/request', { method:'POST', body: JSON.stringify({ amount: Number(amount), payment_method: method, payment_details: details }) }); setMsg('Withdrawal request submitted.'); setAmount(''); setDetails(''); load(); }
    catch(e){ setErr(e.message); }
  };

  const submitSlip = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!slipForm.file) { setErr('Please choose a slip image.'); return; }
    setSlipBusy(true);
    try {
      const up = await uploadImage(slipForm.file);
      const path = up.data?.path || up.path;
      await api('/payment-slips', { method:'POST', body: JSON.stringify({ product_id: Number(slipForm.product_id), amount: Number(slipForm.amount), slip_path: path }) });
      setMsg('Payment slip submitted for verification.');
      setSlipForm({ product_id:'', amount:'', file:null });
      load();
    } catch(e){ setErr(e.message); }
    finally { setSlipBusy(false); }
  };

  const inviteUrl = code ? `${window.location.origin}/register?ref=${encodeURIComponent(code)}` : '';

  const copyInvite = async () => {
    if (!inviteUrl) return;
    setErr(''); setMsg('');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = inviteUrl;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setMsg('Invitation link copied! Share it with new users.');
    } catch (_) { setErr('Could not copy automatically. Please select and copy the link.'); }
  };

  const shareInvite = async () => {
    if (!inviteUrl) return;
    const data = { title: 'Join BSDO Sale', text: `Join BSDO Sale using my invitation code ${code}`, url: inviteUrl };
    if (navigator.share) {
      try { await navigator.share(data); return; }
      catch (e) { if (e?.name === 'AbortError') return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text} ${inviteUrl}`)}`, '_blank', 'noopener,noreferrer');
  };

  if(!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      {msg && <p className="msg">{msg}</p>}
      {err && <p className="error">{err}</p>}
      <div className="stats" style={{marginBottom:20}}>
        <div className="stat"><div className="num">{Number(wallet?.balance||0).toLocaleString()} RWF</div><div className="muted">Wallet balance</div></div>
        <div className="stat"><div className="num">{refs.length}</div><div className="muted">Referrals</div></div>
        <div className="stat"><div className="muted small">Seller code</div><div style={{fontWeight:700}}>{code || '-'}</div></div>
      </div>

      {user?.role === 'seller' && code && (
        <section className="invite-card">
          <div className="invite-card-head">
            <div>
              <h2>Invite new users</h2>
              <p className="muted small">Share your invitation link or code. New users who register with it are credited to you.</p>
            </div>
            <span className="invite-code">{code}</span>
          </div>
          <div className="invite-link-row">
            <input aria-label="Your invitation link" value={inviteUrl} readOnly onFocus={e=>e.target.select()} />
            <button type="button" className="btn" onClick={copyInvite}>Copy link</button>
            <button type="button" className="btn secondary" onClick={shareInvite}>Share</button>
          </div>
        </section>
      )}

      <h2>Request withdrawal</h2>
      <form className="form" onSubmit={submit} style={{marginBottom:20}}>
        <div className="two">
          <label>Amount<input type="number" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required /></label>
          <label>Method<select value={method} onChange={e=>setMethod(e.target.value)}><option value="mobile_money">Mobile money</option><option value="bank">Bank</option><option value="paypal">PayPal</option></select></label>
        </div>
        <label>Payment details<input value={details} onChange={e=>setDetails(e.target.value)} placeholder="Account/phone details" required /></label>
        <button className="btn" type="submit">Submit request</button>
      </form>

      <h2>Withdrawal history</h2>
      <table className="table" style={{marginBottom:20}}>
        <thead><tr><th>ID</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{withdrawals.map(w => <tr key={w.id}><td>{w.id}</td><td>{Number(w.amount).toLocaleString()}</td><td>{w.payment_method}</td><td>{w.status}</td><td>{new Date(w.created_at).toLocaleString()}</td></tr>)}{!withdrawals.length && <tr><td colSpan="5" className="muted">No withdrawals.</td></tr>}</tbody>
      </table>

      {user?.role === 'seller' && (
        <>
          <h2>Payment slips</h2>
          <form className="form" onSubmit={submitSlip} style={{marginBottom:20}}>
            <div className="two">
              <label>Product<select value={slipForm.product_id} onChange={e=>setSlipForm({...slipForm,product_id:e.target.value})} required>
                <option value="">Select product</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select></label>
              <label>Amount<input type="number" step="0.01" value={slipForm.amount} onChange={e=>setSlipForm({...slipForm,amount:e.target.value})} required/></label>
            </div>
            <label>Slip image<input type="file" accept="image/*" onChange={e=>setSlipForm({...slipForm,file:e.target.files?.[0]||null})}/></label>
            <button className="btn" type="submit" disabled={slipBusy}>{slipBusy ? 'Uploading…' : 'Submit slip'}</button>
          </form>
          <table className="table" style={{marginBottom:20}}>
            <thead><tr><th>ID</th><th>Product</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>{slips.map(s => <tr key={s.id}><td>{s.id}</td><td>{s.product_name || s.product_id}</td><td>{Number(s.amount).toLocaleString()}</td><td>{s.status}</td><td>{new Date(s.created_at).toLocaleString()}</td></tr>)}{!slips.length && <tr><td colSpan="5" className="muted">No payment slips.</td></tr>}</tbody>
          </table>
        </>
      )}

      <h2>My referrals</h2>
      <table className="table">
        <thead><tr><th>ID</th><th>Invitee</th><th>Role</th><th>Reward</th><th>Date</th></tr></thead>
        <tbody>{refs.map(r => <tr key={r.id}><td>{r.id}</td><td>{r.first_name} {r.last_name} <span className="muted small">{r.email}</span></td><td>{r.invitee_role || r.role}</td><td>{Number(r.reward_to_inviter||0).toLocaleString()}</td><td>{new Date(r.created_at).toLocaleString()}</td></tr>)}{!refs.length && <tr><td colSpan="5" className="muted">No referrals.</td></tr>}</tbody>
      </table>
    </div>
  );
}
