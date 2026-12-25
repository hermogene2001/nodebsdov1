import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingState, Spinner, SkeletonCards } from '../components/Loading';

export default function Inquiries({ initialMode } = {}) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(null); // inquiry id
  const [thread, setThread] = useState(null); // {inquiry, messages}
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [mode, setMode] = useState(initialMode || 'buyer'); // buyer|seller
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadList = async () => {
    setErr('');
    try {
      if (mode === 'seller') {
        const r = await api('/seller/inquiries');
        const inquiries = r.data.inquiries || [];
        setItems(inquiries);
        const requestedId = Number(new URLSearchParams(window.location.search).get('inquiry'));
        if (requestedId && inquiries.some(i => Number(i.id) === requestedId)) await loadThread(requestedId);
      } else {
        const r = await api('/inquiries/my');
        const inquiries = r.data.inquiries || [];
        setItems(inquiries);
        const requestedId = Number(new URLSearchParams(window.location.search).get('inquiry'));
        if (requestedId && inquiries.some(i => Number(i.id) === requestedId)) await loadThread(requestedId);
      }
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const loadThread = async (id) => {
    try {
      const r = await api(`/inquiries/${id}/messages`);
      setThread(r.data);
      setActive(id);
    } catch (e) { setErr(e.message); }
  };

  useEffect(() => { if (user) { setThread(null); setActive(null); loadList(); } }, [user, mode]);
  useEffect(() => { if (!active) return; const t = setInterval(() => loadThread(active), 5000); return () => clearInterval(t); }, [active]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    setSending(true);
    try {
      await api(`/inquiries/${active}/messages`, { method:'POST', body: JSON.stringify({ message: text }) });
      setText('');
      await loadThread(active);
    } catch (e) { setErr(e.message); }
    finally { setSending(false); }
  };

  const deleteMessage = async (messageId) => {
    if (!active || !window.confirm('Delete this message?')) return;
    setErr('');
    try {
      await api(`/inquiries/${active}/messages/${messageId}`, { method:'DELETE' });
      await loadThread(active);
    } catch (e) { setErr(e.message); }
  };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      {!initialMode && <h1>Inquiries / Messages</h1>}
      {err && <p className="error">{err}</p>}
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        <button className={`btn ${mode==='buyer'?'':'secondary'}`} onClick={()=>setMode('buyer')}>My inquiries</button>
        {(user.role==='seller' || user.role==='admin') && <button className={`btn ${mode==='seller'?'':'secondary'}`} onClick={()=>setMode('seller')}>Seller inbox</button>}
      </div>
      <div className="responsive-columns inquiries-layout">
        <div className="card" style={{padding:0, overflow:'hidden'}}>
          <div style={{padding:12, borderBottom:'1px solid #e5e7eb', fontWeight:700}}>Conversations</div>
          <div style={{maxHeight:500, overflow:'auto'}}>
             {loading ? <><LoadingState compact text="Loading conversations…" /><SkeletonCards count={3} /></> : items.map(i => (
              <button type="button" key={i.id} aria-pressed={active===i.id} onClick={()=>loadThread(i.id)} style={{display:'block',width:'100%',padding:12,border:0,borderBottom:'1px solid #f3f4f6',cursor:'pointer',background:active===i.id?'#eef2ff':'#fff',color:'inherit',textAlign:'left'}}>
                <div style={{fontWeight:600}}>{i.product_name || `Product #${i.product_id}`}</div>
                <div className="muted small">{i.subject || 'Inquiry'}</div>
                <div className="muted small">{new Date(i.created_at).toLocaleString()}</div>
              </button>
            ))}
            {!items.length && <div style={{padding:12}} className="muted">No inquiries.</div>}
          </div>
        </div>

        <div className="card" style={{padding:0, display:'flex', flexDirection:'column', minHeight:420}}>
          <div style={{padding:12, borderBottom:'1px solid #e5e7eb', fontWeight:700}}>
            {thread ? (thread.inquiry.subject || `Inquiry #${thread.inquiry.id}`) : 'Select a conversation'}
          </div>
          <div style={{flex:1, padding:12, overflow:'auto', background:'#fafafa'}}>
            {thread?.messages?.map(m => {
              const mine = Number(m.sender_id) === Number(user.id);
              return (
                <div key={m.id} style={{marginBottom:10, display:'flex', justifyContent: mine?'flex-end':'flex-start'}}>
                  <div style={{maxWidth:'75%', background: mine?'#2563eb':'#fff', color: mine?'#fff':'#1f2937', padding:'8px 12px', borderRadius:10, border: mine?'none':'1px solid #e5e7eb'}}>
                    <div className="small" style={{opacity:0.8, marginBottom:4}}>{m.first_name || ''} {m.last_name || ''} ({m.sender_type})</div>
                    <div>{m.message}</div>
                    <div className="small" style={{opacity:0.7, marginTop:4}}>{new Date(m.created_at).toLocaleString()}</div>
                    {mine && <button type="button" className="message-delete" onClick={()=>deleteMessage(m.id)} aria-label="Delete your message">Delete</button>}
                  </div>
                </div>
              );
            })}
            {!thread && <p className="muted">Pick an inquiry from the left.</p>}
          </div>
          {thread && (
            <form onSubmit={send} style={{display:'flex', gap:8, padding:12, borderTop:'1px solid #e5e7eb'}}>
              <input value={text} onChange={e=>setText(e.target.value)} placeholder="Type a message..." />
               <button className="btn" type="submit" disabled={sending}>{sending && <Spinner />} {sending ? 'Sending…' : 'Send'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
