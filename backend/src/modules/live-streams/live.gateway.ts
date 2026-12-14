import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket, OnGatewayConnection } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DatabaseService } from '../../database/database.service';
import * as jwt from 'jsonwebtoken';

const wsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);

@WebSocketGateway({ cors: { origin: wsOrigins, credentials: true }, namespace: '/live' })
export class LiveGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;
  constructor(private db: DatabaseService) {}

  async handleConnection(socket: Socket) {
    try {
      const token = (socket.handshake.auth as any)?.token || (socket.handshake.query as any)?.token;
      if (token && typeof token === 'string') {
        const payload: any = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_change_me');
        socket.data.user = { id: payload.sub, role: payload.role, email: payload.email };
      }
    } catch {
      // allow anonymous connection for public viewing; chat/send can still be limited by REST auth
    }
  }

  @SubscribeMessage('join_stream')
  async handleJoin(@MessageBody() data: { streamId: number; clientId?: string; role?: string }, @ConnectedSocket() socket: Socket) {
    const room = `stream_${data.streamId}`;
    socket.join(room);
    socket.data.streamId = data.streamId;
    socket.data.clientId = data.clientId || socket.id;
    socket.data.role = data.role || 'viewer';
    // notify others (useful for WebRTC broadcaster)
    socket.to(room).emit('viewer_joined', { clientId: socket.data.clientId, role: socket.data.role });
    return { ok: true, room };
  }

  @SubscribeMessage('leave_stream')
  async handleLeave(@MessageBody() data: { streamId: number }, @ConnectedSocket() socket: Socket) {
    const room = `stream_${data.streamId}`;
    socket.leave(room);
    socket.to(room).emit('viewer_left', { clientId: socket.data.clientId });
    return { ok: true };
  }

  @SubscribeMessage('chat_message')
  async handleChat(@MessageBody() data: { streamId: number; userId?: number; message: string; senderName?: string; isSeller?: boolean }, @ConnectedSocket() socket: Socket) {
    const room = `stream_${data.streamId}`;
    const message = (data.message || '').toString().trim();
    if (!message) return { ok: false };
    const userId = socket.data.user?.id || data.userId || null;
    const isSeller = data.isSeller ? 1 : 0;
    try {
      await this.db.execute(
        'INSERT INTO live_stream_chat (stream_id, user_id, message, message_type, is_seller, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [Number(data.streamId), userId, message, 'text', isSeller]
      );
    } catch (_) { /* still broadcast */ }
    const payload = {
      streamId: Number(data.streamId),
      userId,
      message,
      senderName: data.senderName || 'User',
      is_seller: data.isSeller ? 1 : 0,
      created_at: new Date().toISOString(),
    };
    this.server.to(room).emit('chat_message', payload);
    return { ok: true };
  }

  @SubscribeMessage('webrtc_signal')
  async handleSignal(@MessageBody() data: { streamId: number; targetClientId?: string; messageType: string; messageData: any; senderClientId?: string; senderRole?: string }, @ConnectedSocket() socket: Socket) {
    const room = `stream_${data.streamId}`;
    const payload = {
      ...data,
      senderClientId: data.senderClientId || socket.data.clientId || socket.id,
    };
    if (data.targetClientId) {
      // send to specific client in room
      const sockets = await this.server.in(room).fetchSockets();
      for (const s of sockets) {
        if (s.data.clientId === data.targetClientId) {
          s.emit('webrtc_signal', payload);
        }
      }
    } else {
      socket.to(room).emit('webrtc_signal', payload);
    }
    return { ok: true };
  }
}
