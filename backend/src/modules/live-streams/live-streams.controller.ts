import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { LiveStartDto, LiveChatDto } from '../../common/dtos';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import * as crypto from 'crypto';

function makeKey() { return crypto.randomBytes(12).toString('hex'); }
function makeInvite() { return crypto.randomBytes(8).toString('hex'); }

@Controller('live_streams')
export class LiveStreamsController {
  constructor(private db: DatabaseService) {}

  @Get('list')
  async list(
    @Query('page') page = '1',
    @Query('limit') limit = '12',
    @Query('is_live') isLive?: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
  ) {
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (p - 1) * l;
    const where: string[] = [];
    const params: any[] = [];
    if (isLive !== undefined) { where.push('ls.is_live = ?'); params.push(isLive === '1' || isLive === 'true' ? 1 : 0); }
    else { where.push('ls.is_live = 1'); }
    if (status) { where.push('ls.status = ?'); params.push(status); }
    if (category) { where.push('c.name = ?'); params.push(category); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const rows = await this.db.query(
      `SELECT ls.*, u.first_name, u.last_name, u.store_name, c.name AS category_name
       FROM live_streams ls
       LEFT JOIN users u ON u.id = ls.seller_id
       LEFT JOIN categories c ON c.id = ls.category_id
       ${whereSql}
       ORDER BY ls.started_at DESC, ls.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, l, offset]
    );
    const countRow: any = await this.db.queryOne(
      `SELECT COUNT(*) as total FROM live_streams ls
       LEFT JOIN categories c ON c.id = ls.category_id ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);
    const pagination = {
      current_page: p,
      total_pages: Math.ceil(total / l),
      total_items: total,
      per_page: l,
    };
    return {
      success: true,
      data: { streams: rows, live_streams: rows, pagination },
      // legacy mobile contract
      streams: rows,
      pagination,
    };
  }


  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @Get('seller/mine')
  async mine(@CurrentUser() user: any) {
    const rows = await this.db.query('SELECT * FROM live_streams WHERE seller_id = ? ORDER BY created_at DESC LIMIT 100', [user.id]);
    return { success: true, data: { live_streams: rows } };
  }
  @Get(':id')
  async detail(@Param('id') id: string) {
    const row: any = await this.db.queryOne(
      `SELECT ls.*, u.first_name, u.last_name, u.store_name FROM live_streams ls
       LEFT JOIN users u ON u.id = ls.seller_id WHERE ls.id = ? LIMIT 1`,
      [Number(id)]
    );
    if (!row) return { success: false, message: 'Stream not found' };
    return { success: true, data: { stream: row } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @HttpCode(HttpStatus.OK)
  @Post('start')
  async start(@CurrentUser() user: any, @Body() body: LiveStartDto) {
    const title = (body.title || 'Live stream').toString().slice(0, 255);
    const description = (body.description || '').toString();
    const streamKey = makeKey();
    const invite = makeInvite();
    const rtmpBase = process.env.RTMP_BASE_URL || 'rtmp://localhost:1935/live';
    const hlsBase = process.env.HLS_BASE_URL || 'http://localhost:8080/hls';
    const rtmpUrl = `${rtmpBase}/${streamKey}`;
    const hlsUrl = `${hlsBase}/${streamKey}/index.m3u8`;
    const res = await this.db.execute(
      `INSERT INTO live_streams (seller_id, title, description, stream_key, streaming_method, invitation_code, invitation_enabled, rtmp_url, hls_url, invite_code, is_live, status, started_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'live', NOW(), NOW())`,
      [user.id, title, description, streamKey, 'rtmp', invite, 0, rtmpUrl, hlsUrl, invite]
    );
    const row = await this.db.queryOne('SELECT * FROM live_streams WHERE id = ?', [res.insertId]);
    return { success: true, message: 'Stream started', data: { stream: row } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @HttpCode(HttpStatus.OK)
  @Post(':id/end')
  async end(@CurrentUser() user: any, @Param('id') id: string) {
    const row: any = await this.db.queryOne('SELECT * FROM live_streams WHERE id = ? LIMIT 1', [Number(id)]);
    if (!row) return { success: false, message: 'Stream not found' };
    if (user.role !== 'admin' && row.seller_id !== user.id) throw new ForbiddenException('Not your stream');
    await this.db.execute("UPDATE live_streams SET is_live=0, status='ended', ended_at=NOW() WHERE id=?", [Number(id)]);
    return { success: true, message: 'Stream ended' };
  }

  @Get(':id/chat')
  async getChat(@Param('id') id: string) {
    const rows = await this.db.query(
      `SELECT c.*, u.first_name, u.last_name FROM live_stream_chat c
       LEFT JOIN users u ON u.id=c.user_id WHERE c.stream_id = ? ORDER BY c.created_at DESC LIMIT 100`,
      [Number(id)]
    );
    return { success: true, data: { messages: rows.reverse() } };
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':id/chat')
  async sendChat(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const message = (body.message || '').toString().trim();
    if (!message) return { success: false, message: 'message is required' };
    const stream: any = await this.db.queryOne('SELECT id, seller_id FROM live_streams WHERE id=? LIMIT 1', [Number(id)]);
    if (!stream) return { success: false, message: 'Stream not found' };
    const isSeller = stream.seller_id === user.id ? 1 : 0;
    const res = await this.db.execute(
      'INSERT INTO live_stream_chat (stream_id, user_id, message, message_type, is_seller, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [Number(id), user.id, message, 'text', isSeller]
    );
    return { success: true, data: { id: res.insertId } };
  }

  // Basic WebRTC signaling (polling) using existing webrtc_signals table
  @HttpCode(HttpStatus.OK)
  @Post(':id/webrtc/signal')
  async postSignal(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const roomId = `stream_${id}`;
    const senderClientId = (body.sender_client_id || `u_${user?.id || 'anon'}`).toString().slice(0, 120);
    const targetClientId = body.target_client_id ? body.target_client_id.toString().slice(0, 120) : null;
    const senderRole = body.sender_role === 'broadcaster' ? 'broadcaster' : 'viewer';
    const messageType = (body.message_type || 'candidate').toString();
    const allowed = ['viewer_join','viewer_leave','offer','answer','candidate'];
    if (!allowed.includes(messageType)) return { success: false, message: 'Invalid message_type' };
    const payload = typeof body.message_data === 'string' ? body.message_data : JSON.stringify(body.message_data || {});
    await this.db.execute(
      'INSERT INTO webrtc_signals (room_id, sender_id, sender_client_id, target_client_id, sender_role, message_type, message_data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
      [roomId, user?.id || 0, senderClientId, targetClientId, senderRole, messageType, payload]
    );
    return { success: true };
  }

  @Get(':id/webrtc/signals')
  async getSignals(@Param('id') id: string, @Query('since_id') sinceId?: string, @Query('client_id') clientId?: string) {
    const roomId = `stream_${id}`;
    const since = Number(sinceId || 0);
    // return signals targeted to this client or broadcast (null target), excluding own messages
    const params: any[] = [roomId, since];
    let sql = 'SELECT * FROM webrtc_signals WHERE room_id = ? AND id > ?';
    if (clientId) { sql += ' AND (target_client_id IS NULL OR target_client_id = ?) AND sender_client_id <> ?'; params.push(clientId, clientId); }
    sql += ' ORDER BY id ASC LIMIT 200';
    const rows = await this.db.query(sql, params);
    return { success: true, data: { signals: rows } };
  }
}
