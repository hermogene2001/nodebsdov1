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

export default function SellerBroadcast() {
  const { id } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [err, setErr] = useState('');
  const peersRef = useRef(new Map()); // viewerClientId -> RTCPeerConnection
  const streamRef = useRef(null);
  const sinceRef = useRef(0);
  const clientIdRef = useRef(`broadcaster_${Math.random().toString(16).slice(2)}`);
  const socketRef = useRef(null);

  useEffect(() => { return () => { stop(); }; }, []);

  const stop = () => {
    try { peersRef.current.forEach(pc => pc.close()); } catch {}
    peersRef.current.clear();
    try { streamRef.current?.getTracks()?.forEach(t => t.stop()); } catch {}
    streamRef.current = null;
    try { socketRef.current?.disconnect(); } catch {}
    socketRef.current = null;
    setStatus('stopped');
  };

  const start = async () => {
    setErr('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = media;
      if (videoRef.current) videoRef.current.srcObject = media;
      setStatus('broadcasting');
      // realtime signaling via socket
      const s = io(`${SOCKET_URL}/live`, { transports: ['websocket', 'polling'], auth: { token: localStorage.getItem('token') } });
      socketRef.current = s;
      s.emit('join_stream', { streamId: Number(id) });
      s.on('webrtc_signal', async (payload) => {
        try {
          if (payload.targetClientId && payload.targetClientId !== clientIdRef.current) return;
          if (payload.senderClientId === clientIdRef.current) return;
          let data = payload.messageData; try { data = JSON.parse(data); } catch {}
          if (payload.messageType === 'viewer_join') {
            await handleViewerJoin(payload.senderClientId);
          } else if (payload.messageType === 'answer' && payload.senderClientId) {
            const pc = peersRef.current.get(payload.senderClientId);
            if (pc && !pc.currentRemoteDescription) await pc.setRemoteDescription(new RTCSessionDescription(data));
          } else if (payload.messageType === 'candidate' && payload.senderClientId) {
            const pc = peersRef.current.get(payload.senderClientId);
            if (pc && data) try { await pc.addIceCandidate(new RTCIceCandidate(data)); } catch {}
          } else if (payload.messageType === 'viewer_leave' && payload.senderClientId) {
            const pc = peersRef.current.get(payload.senderClientId);
            if (pc) { try{pc.close();}catch{} peersRef.current.delete(payload.senderClientId); }
          }
        } catch {}
      });
      poll(); // fallback polling loop
    } catch (e) { setErr(e.message || 'Camera/mic access failed'); }
  };

  const postSignal = async (message_type, message_data, target_client_id = null) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('webrtc_signal', {
        streamId: Number(id),
        targetClientId: target_client_id,
        senderClientId: clientIdRef.current,
        senderRole: 'broadcaster',
        messageType: message_type,
        messageData: message_data,
      });
    }
    try {
      await api(`/live_streams/${id}/webrtc/signal`, {
        method: 'POST',
        body: JSON.stringify({ sender_client_id: clientIdRef.current, sender_role: 'broadcaster', message_type, message_data, target_client_id })
      });
    } catch {}
  };

  const handleViewerJoin = async (viewerClientId) => {
    if (!streamRef.current) return;
    if (peersRef.current.has(viewerClientId)) return;
    const pc = new RTCPeerConnection(ice);
    peersRef.current.set(viewerClientId, pc);
    streamRef.current.getTracks().forEach(track => pc.addTrack(track, streamRef.current));
    pc.onicecandidate = (ev) => { if (ev.candidate) postSignal('candidate', ev.candidate, viewerClientId).catch(()=>{}); };
    pc.onconnectionstatechange = () => {
      if (['failed','closed','disconnected'].includes(pc.connectionState)) { peersRef.current.delete(viewerClientId); try{pc.close();}catch{} }
    };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await postSignal('offer', offer, viewerClientId);
  };

  const poll = async () => {
    if (!streamRef.current) return;
    try {
      const r = await api(`/live_streams/${id}/webrtc/signals?since_id=${sinceRef.current}&client_id=${encodeURIComponent(clientIdRef.current)}`);
      const signals = r.data.signals || [];
      for (const s of signals) {
        sinceRef.current = Math.max(sinceRef.current, s.id);
        let data = s.message_data;
        try { data = JSON.parse(data); } catch {}
        if (s.message_type === 'viewer_join') {
          await handleViewerJoin(s.sender_client_id);
        } else if (s.message_type === 'answer' && s.sender_client_id) {
          const pc = peersRef.current.get(s.sender_client_id);
          if (pc && !pc.currentRemoteDescription) await pc.setRemoteDescription(new RTCSessionDescription(data));
        } else if (s.message_type === 'candidate' && s.sender_client_id) {
          const pc = peersRef.current.get(s.sender_client_id);
          if (pc && data) try { await pc.addIceCandidate(new RTCIceCandidate(data)); } catch {}
        } else if (s.message_type === 'viewer_leave' && s.sender_client_id) {
          const pc = peersRef.current.get(s.sender_client_id);
          if (pc) { try{pc.close();}catch{} peersRef.current.delete(s.sender_client_id); }
        }
      }
    } catch (e) { /* ignore polling errors */ }
    setTimeout(poll, 2000);
  };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      <h1>Browser Broadcast (Stream #{id})</h1>
      <p className="muted">This uses WebRTC signaling via the NestJS API (polling). For RTMP/OBS streaming, use the RTMP URL from the Go Live page.</p>
      {err && <p className="error">{err}</p>}
      <div className="row" style={{marginBottom:12}}>
        <button className="btn" onClick={start} disabled={status==='broadcasting'}>Start camera</button>
        <button className="btn secondary" onClick={stop}>Stop</button>
        <span className="muted">Status: {status}</span>
      </div>
      <video ref={videoRef} autoPlay muted playsInline style={{width:'100%', maxWidth:720, background:'#000', borderRadius:12}} />
      <p className="muted small" style={{marginTop:12}}>Keep this page open while broadcasting. Viewers can open the watch page and join via WebRTC.</p>
    </div>
  );
}
