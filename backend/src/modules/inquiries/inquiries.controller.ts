import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { DatabaseService } from '../../database/database.service';
import { InquiryCreateDto, MessageSendDto } from '../../common/dtos';

@Controller('inquiries')
@UseGuards(JwtAuthGuard)
export class InquiriesController {
  constructor(private db: DatabaseService) {}

  private async getInquiryForUser(inquiryId: number, user: any) {
    const inq: any = await this.db.queryOne(
      `SELECT i.*, p.name AS product_name, COALESCE(p.name, 'Product inquiry') AS subject
       FROM inquiries i LEFT JOIN products p ON p.id = i.product_id WHERE i.id = ? LIMIT 1`,
      [inquiryId]
    );
    if (!inq) return null;
    if (user.role === 'admin' || Number(inq.user_id) === Number(user.id) || Number(inq.seller_id) === Number(user.id)) return inq;
    throw new ForbiddenException('Access denied');
  }

  @HttpCode(HttpStatus.OK)
  @Post('create')
  async create(@CurrentUser() user: any, @Body() body: InquiryCreateDto) {
    if (body.consent_confirmed !== true || body.consent_version !== '2026-12-19') throw new ForbiddenException('Please confirm that your message and account name can be shared with the seller.');
    const productId = Number(body.product_id);
    const message = (body.message || '').toString();
    if (!productId || !message) return { success: false, message: 'product_id and message are required' };

    const product: any = await this.db.queryOne('SELECT id, seller_id, name FROM products WHERE id = ? LIMIT 1', [productId]);
    if (!product) return { success: false, message: 'Product not found' };

    const res = await this.db.execute(
      'INSERT INTO inquiries (product_id, user_id, seller_id, message, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [productId, user.id, product.seller_id, message, 'open']
    );
    const inquiryId = res.insertId;
    await this.db.execute('INSERT INTO inquiry_consents (inquiry_id, user_id, consent_version, consented_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)', [inquiryId, user.id, body.consent_version]);
    // also store first message in inquiry_messages
    try {
      await this.db.execute(
        'INSERT INTO inquiry_messages (inquiry_id, sender_id, sender_type, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, NOW())',
        [inquiryId, user.id, 'user', message]
      );
    } catch (_) {}
    return { success: true, message: 'Inquiry created', data: { inquiry_id: inquiryId } };
  }

  @Get('my')
  async my(@CurrentUser() user: any) {
    const rows = await this.db.query(
      `SELECT i.*, p.name as product_name, COALESCE(p.name, 'Product inquiry') AS subject
       FROM inquiries i LEFT JOIN products p ON p.id = i.product_id
       WHERE i.user_id = ? ORDER BY i.created_at DESC LIMIT 200`,
      [user.id]
    );
    return { success: true, data: { inquiries: rows } };
  }

  @Get(':id/messages')
  async messages(@CurrentUser() user: any, @Param('id') id: string) {
    const inq = await this.getInquiryForUser(Number(id), user);
    if (!inq) return { success: false, message: 'Inquiry not found' };
    const rows = await this.db.query(
      `SELECT m.*, u.first_name, u.last_name, u.role FROM inquiry_messages m
       LEFT JOIN users u ON u.id = m.sender_id
       WHERE m.inquiry_id = ? ORDER BY m.created_at ASC LIMIT 500`,
      [Number(id)]
    );
    // mark as read for the other side (best-effort)
    try {
      const myType = inq.seller_id === user.id ? 'seller' : 'user';
      await this.db.execute('UPDATE inquiry_messages SET is_read=1 WHERE inquiry_id=? AND sender_type <> ?', [Number(id), myType]);
    } catch (_) {}
    return { success: true, data: { inquiry: inq, messages: rows } };
  }

  @HttpCode(HttpStatus.OK)
  @Post(':id/messages')
  async sendMessage(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const inq: any = await this.getInquiryForUser(Number(id), user);
    if (!inq) return { success: false, message: 'Inquiry not found' };
    const message = (body.message || '').toString().trim();
    if (!message) return { success: false, message: 'message is required' };
    const senderType = inq.seller_id === user.id ? 'seller' : 'user';
    const res = await this.db.execute(
      'INSERT INTO inquiry_messages (inquiry_id, sender_id, sender_type, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, NOW())',
      [Number(id), user.id, senderType, message]
    );
    return { success: true, data: { id: res.insertId } };
  }

  @Delete(':id/messages/:messageId')
  async deleteMessage(@CurrentUser() user: any, @Param('id') id: string, @Param('messageId') messageId: string) {
    const inquiryId = Number(id);
    const messageIdNumber = Number(messageId);
    const inquiry = await this.getInquiryForUser(inquiryId, user);
    if (!inquiry) return { success: false, message: 'Inquiry not found' };

    const message: any = await this.db.queryOne(
      'SELECT id, sender_id, message FROM inquiry_messages WHERE id = ? AND inquiry_id = ? LIMIT 1',
      [messageIdNumber, inquiryId]
    );
    if (!message) return { success: false, message: 'Message not found' };
    if (Number(message.sender_id) !== Number(user.id)) {
      throw new ForbiddenException('You can only delete your own messages.');
    }

    await this.db.execute('DELETE FROM inquiry_messages WHERE id = ? AND inquiry_id = ?', [messageIdNumber, inquiryId]);
    if (Number(inquiry.user_id) === Number(user.id) && inquiry.message === message.message) {
      await this.db.execute('UPDATE inquiries SET message = ? WHERE id = ?', ['', inquiryId]);
    }
    return { success: true, message: 'Message deleted.' };
  }
}
