import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function SellerLive() {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [streams, setStreams] = useState([]);

  const load = async () => {
    try { setStreams((await api('/live_streams/seller/mine')).data.live_streams || []); } catch(e){ setErr(e.message); }
  };
  useEffect(()=>{ if(user) load(); },[user]);

  const start = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try {
      const r = await api('/live_streams/start', { method:'POST', body: JSON.stringify({ title, description }) });
      setMsg(`Stream started (id ${r.data.stream.id}). RTMP: ${r.data.stream.rtmp_url} | key: ${r.data.stream.stream_key}`);
      setTitle(''); setDescription(''); load();
    } catch(e){ setErr(e.message); }
  };
  const end = async (id) => { try { await api(`/live_streams/${id}/end`, { method:'POST' }); load(); } catch(e){ setErr(e.message); } };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      <h1>Go Live (Seller)</h1>
      {msg && <p className="msg">{msg}</p>}
      {err && <p className="error">{err}</p>}
      <form className="form" onSubmit={start} style={{marginBottom:20}}>
        <label>Title<input value={title} onChange={e=>setTitle(e.target.value)} required /></label>
        <label>Description<input value={description} onChange={e=>setDescription(e.target.value)} /></label>
        <button className="btn" type="submit">Start live stream</button>
      </form>

      <h2>My streams</h2>
      <table className="table">
        <thead><tr><th>ID</th><th>Title</th><th>Status</th><th>RTMP/HLS</th><th></th></tr></thead>
        <tbody>
          {streams.map(s => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td><Link to={`/live/${s.id}`}>{s.title}</Link></td>
              <td>{s.status} {Number(s.is_live)===1 ? '●' : ''}</td>
              <td className="small muted">{s.rtmp_url || '-'}<br/>{s.hls_url || ''}</td>
              <td style={{display:'flex',gap:8}}>
                {Number(s.is_live)===1 && <Link className="btn secondary" to={`/seller/live/${s.id}/broadcast`}>Broadcast</Link>}
                {Number(s.is_live)===1 && <button className="btn secondary" onClick={()=>end(s.id)}>End</button>}
              </td>
            </tr>
          ))}
          {!streams.length && <tr><td colSpan="5" className="muted">No streams.</td></tr>}
        </tbody>
      </table>
      <p className="muted small" style={{marginTop:12}}>Note: RTMP publishing/playback uses the existing Node streaming server (`node-media-server` / ffmpeg) configured in the original project. Set RTMP_BASE_URL / HLS_BASE_URL in backend .env if needed.</p>
    </div>
  );
}
