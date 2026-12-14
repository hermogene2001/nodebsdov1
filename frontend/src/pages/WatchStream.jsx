import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

const ice = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');
const SOCKET_URL = API_BASE.replace(/\/api\/?$/, '');

export default function WatchStream() {
  const { id } = useParams();
  const { user } = useAuth();
  const [stream, setStream] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [webrtcStatus, setWebrtcStatus] = useState('idle');
  const videoRef = useRef(null);
  const pcRef = useRef(null);
  const sinceRef = useRef(0);
  const clientIdRef = useRef(`viewer_${Math.random().toString(16).slice(2)}`);
  const pollRef = useRef(null);
  const socketRef = useRef(null);

  const load = async () => { try { const r = await api(`/live_streams/${id}`); setStream(r.data.stream); } catch (e) { setErr(e.message); } };
  const loadChat = async () => { try { const r = await api(`/live_streams/${id}/chat`); setMessages(r.data.messages || []); } catch {} };

  useEffect(() => { load(); loadChat(); }, [id]);
  useEffect(() => { const t = setInterval(() => { load(); }, 10000); return () => clearInterval(t); }, [id]);

  // Socket.IO for real-time chat
  useEffect(() => {
    const s = io(`${SOCKET_URL}/live`, { transports: ['websocket', 'polling'] });
    socketRef.current = s;
    s.emit('join_stream', { streamId: Number(id), clientId: clientIdRef.current, role: 'viewer' });
    s.on('chat_message', (msg) => {
      if (Number(msg.streamId) !== Number(id)) return;
      setMessages(prev => [...prev, { id: `ws_${Date.now()}_${Math.random()}`, ...msg, first_name: msg.senderName, last_name: '' }]);
    });
    s.on('webrtc_signal', async (payload) => {
      try {
        if (payload.targetClientId && payload.targetClientId !== clientIdRef.current) return;
        if (payload.senderClientId === clientIdRef.current) return;
        let data = payload.messageData; try { data = JSON.parse(data); } catch {}
        if (payload.messageType === 'offer') {
          let pc = pcRef.current;
          if (!pc) {
            pc = new RTCPeerConnection(ice);
            pcRef.current = pc;
            pc.ontrack = (ev) => { if (videoRef.current) videoRef.current.srcObject = ev.streams[0]; };
            pc.onicecandidate = (ev) => { if (ev.candidate) postSignal('candidate', ev.candidate, payload.senderClientId).catch(()=>{}); };
          }
          if (pc.signalingState !== 'stable' && pc.currentRemoteDescription) return;
          await pc.setRemoteDescription(new RTCSessionDescription(data));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await postSignal('answer', answer, payload.senderClientId);
          setWebrtcStatus('connected');
        } else if (payload.messageType === 'candidate' && pcRef.current && data) {
          try { await pcRef.current.addIceCandidate(new RTCIceCandidate(data)); } catch {}
        }
      } catch {}
    });
    return () => { s.emit('leave_stream', { streamId: Number(id) }); s.disconnect(); };
  }, [id]);

  useEffect(() => () => { stopWebrtc(); }, []);

  const postSignal = async (message_type, message_data, target_client_id = null) => {
    // prefer socket for realtime, also persist via REST for reliability
    if (socketRef.current?.connected) {
      socketRef.current.emit('webrtc_signal', {
        streamId: Number(id),
        targetClientId: target_client_id,
        senderClientId: clientIdRef.current,
        senderRole: 'viewer',
        messageType: message_type,
        messageData: message_data,
      });
    }
    try {
      await api(`/live_streams/${id}/webrtc/signal`, {
        method: 'POST',
        body: JSON.stringify({ sender_client_id: clientIdRef.current, sender_role: 'viewer', message_type, message_data, target_client_id })
      });
    } catch {}
  };

  const stopWebrtc = async () => {
    try { if (pollRef.current) clearTimeout(pollRef.current); } catch {}
    try { if (pcRef.current) pcRef.current.close(); } catch {}
    pcRef.current = null;
    setWebrtcStatus('stopped');
    try { await postSignal('viewer_leave', {}); } catch {}
  };

  const pollSignals = async () => {
    try {
      const r = await api(`/live_streams/${id}/webrtc/signals?since_id=${sinceRef.current}&client_id=${encodeURIComponent(clientIdRef.current)}`);
      const signals = r.data.signals || [];
      for (const s of signals) {
        sinceRef.current = Math.max(sinceRef.current, s.id);
        let data = s.message_data; try { data = JSON.parse(data); } catch {}
        if (s.message_type === 'offer') {
          let pc = pcRef.current;
          if (!pc) {
            pc = new RTCPeerConnection(ice);
            pcRef.current = pc;
            pc.ontrack = (ev) => { if (videoRef.current) videoRef.current.srcObject = ev.streams[0]; };
            pc.onicecandidate = (ev) => { if (ev.candidate) postSignal('candidate', ev.candidate, s.sender_client_id).catch(()=>{}); };
          }
          await pc.setRemoteDescription(new RTCSessionDescription(data));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await postSignal('answer', answer, s.sender_client_id);
          setWebrtcStatus('connected');
        } else if (s.message_type === 'candidate' && pcRef.current && data) {
          try { await pcRef.current.addIceCandidate(new RTCIceCandidate(data)); } catch {}
        }
      }
    } catch {}
    pollRef.current = setTimeout(pollSignals, 2000);
  };

  const joinWebrtc = async () => {
    setErr('');
    try {
      setWebrtcStatus('joining...');
      await postSignal('viewer_join', { client_id: clientIdRef.current });
      pollSignals();
    } catch (e) { setErr(e.message); setWebrtcStatus('error'); }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msg = text.trim();
    setText('');
    // real-time via socket
    if (socketRef.current?.connected) {
      socketRef.current.emit('chat_message', {
        streamId: Number(id),
        userId: user?.id || null,
        message: msg,
        senderName: user ? `${user.first_name} ${user.last_name}` : 'Guest',
        isSeller: user?.role === 'seller'
      });
    } else {
      // fallback to REST
      try { await api(`/live_streams/${id}/chat`, { method:'POST', body: JSON.stringify({ message: msg }) }); loadChat(); }
      catch (e) { setErr(e.message); }
    }
  };

  if (!stream) return <div className="container"><p>{err || 'Loading...'}</p></div>;
  const isLive = Number(stream.is_live) === 1 || stream.status === 'live';
  return (
    <div className="container">
      <h1>{stream.title} {isLive && <span style={{color:'#dc2626'}}>● LIVE</span>}</h1>
      <p className="muted">By {stream.store_name || `${stream.first_name||''} ${stream.last_name||''}`} | Status: {stream.status}</p>
      {err && <p className="error">{err}</p>}
      <div className="responsive-columns stream-layout">
        <div>
          <div className="card" style={{padding:12}}>
            <div style={{display:'flex', gap:8, marginBottom:10, flexWrap:'wrap'}}>
              <button className="btn" onClick={joinWebrtc} disabled={webrtcStatus==='connected' || webrtcStatus==='joining...'}>Join via WebRTC</button>
              <button className="btn secondary" onClick={stopWebrtc}>Stop WebRTC</button>
              <span className="muted small">WebRTC: {webrtcStatus}</span>
            </div>
            <video ref={videoRef} autoPlay playsInline controls style={{width:'100%', maxHeight:420, background:'#000'}} />
            {stream.hls_url && <p className="muted small" style={{marginTop:8}}>HLS: <a href={stream.hls_url} target="_blank" rel="noreferrer">{stream.hls_url}</a></p>}
            {stream.rtmp_url && <p className="muted small">RTMP (broadcaster): {stream.rtmp_url}</p>}
            {stream.description && <p style={{marginTop:12}}>{stream.description}</p>}
          </div>
        </div>
        <div className="card" style={{padding:0, display:'flex', flexDirection:'column', minHeight:420}}>
          <div style={{padding:12, borderBottom:'1px solid #e5e7eb', fontWeight:700}}>Live chat (real-time)</div>
          <div style={{flex:1, padding:12, overflow:'auto', background:'#fafafa'}}>
            {messages.map(m => (
              <div key={m.id} style={{marginBottom:8}}>
                <span style={{fontWeight:600}}>{m.first_name || m.senderName || 'User'}{m.is_seller ? ' (seller)' : ''}: </span>
                <span>{m.message}</span>
              </div>
            ))}
            {!messages.length && <p className="muted small">No messages yet.</p>}
          </div>
          {user ? (
            <form onSubmit={send} style={{display:'flex', gap:8, padding:12, borderTop:'1px solid #e5e7eb'}}>
              <input value={text} onChange={e=>setText(e.target.value)} placeholder="Say something..." />
              <button className="btn" type="submit">Send</button>
            </form>
          ) : <div style={{padding:12}} className="muted small">Login to chat.</div>}
        </div>
      </div>
    </div>
  );
}
