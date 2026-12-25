import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { LoadingState, SkeletonCards } from '../components/Loading';

export default function LiveStreams() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => { (async()=>{ try{ setItems((await api('/live_streams/list')).data.live_streams || []); } catch(e){ setErr(e.message);} finally { setLoading(false); } })(); }, []);
  return (
    <div className="container">
      <h1>Live Streams</h1>
      {err && <p className="error">{err}</p>}
      {loading ? <><LoadingState compact text="Finding live streams…" /><SkeletonCards count={3} /></> : <div className="grid">
        {items.map(s => (
          <Link to={`/live/${s.id}`} key={s.id} className="card" style={{padding:16}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
              <strong>{s.title}</strong>
              {Number(s.is_live)===1 ? <span style={{color:'#dc2626',fontWeight:700}}>● LIVE</span> : <span className="muted small">{s.status}</span>}
            </div>
            <div className="muted small">{s.store_name || `${s.first_name||''} ${s.last_name||''}`}</div>
            <p className="muted small" style={{marginBottom:0}}>{s.description || ''}</p>
          </Link>
        ))}
        {!items.length && <p className="muted">No live streams right now.</p>}
      </div>}
    </div>
  );
}
