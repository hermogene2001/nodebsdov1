import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put, Delete, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';
import { PaymentSlipDto } from '../../common/dtos';

@Controller()
export class PaymentsController {
  constructor(private db: DatabaseService) {}

  @Get('payment-channels')
  async listChannels() {
    const rows = await this.db.query('SELECT * FROM payment_channels WHERE is_active = 1 ORDER BY id DESC');
    return { success: true, data: { channels: rows } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/payment-channels')
  async adminListChannels() {
    const rows = await this.db.query('SELECT * FROM payment_channels ORDER BY id DESC');
    return { success: true, data: { channels: rows } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/payment-channels')
  async createChannel(@Body() body: any) {
    const res = await this.db.execute(
      `INSERT INTO payment_channels (name,type,details,account_name,account_number,bank_name,branch_name,country,is_active)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [body.name||'', body.type||'other', body.details||'', body.account_name||null, body.account_number||null, body.bank_name||null, body.branch_name||null, body.country||null, body.is_active ? 1 : 0]
    );
    return { success: true, data: { id: res.insertId } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Put('admin/payment-channels/:id')
  async updateChannel(@Param('id') id: string, @Body() body: any) {
    await this.db.execute(
      `UPDATE payment_channels SET name=?,type=?,details=?,account_name=?,account_number=?,bank_name=?,branch_name=?,country=?,is_active=? WHERE id=?`,
      [body.name||'', body.type||'other', body.details||'', body.account_name||null, body.account_number||null, body.bank_name||null, body.branch_name||null, body.country||null, body.is_active ? 1 : 0, Number(id)]
    );
    return { success: true, message: 'Updated' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete('admin/payment-channels/:id')
  async deleteChannel(@Param('id') id: string) {
    await this.db.execute('DELETE FROM payment_channels WHERE id=?', [Number(id)]);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('payment-slips/my')
  async mySlips(@CurrentUser() user: any) {
    const rows = await this.db.query(
      `SELECT s.*, p.name AS product_name FROM payment_slips s
       LEFT JOIN products p ON p.id = s.product_id
       WHERE s.seller_id = ? ORDER BY s.created_at DESC LIMIT 200`,
      [user.id]
    );
    return { success: true, data: { slips: rows } };
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('payment-slips')
  async createSlip(@CurrentUser() user: any, @Body() body: PaymentSlipDto) {
    const res = await this.db.execute(
      `INSERT INTO payment_slips (product_id,seller_id,slip_path,amount,verification_rate,status,created_at) VALUES (?,?,?,?,?, 'pending', NOW())`,
      [Number(body.product_id), user.id, body.slip_path || '', Number(body.amount||0), Number(body.verification_rate||0.5)]
    );
    return { success: true, data: { id: res.insertId } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/payment-slips')
  async adminSlips() {
    const rows = await this.db.query(
      `SELECT s.*, p.name as product_name, u.first_name, u.last_name FROM payment_slips s
       LEFT JOIN products p ON p.id=s.product_id LEFT JOIN users u ON u.id=s.seller_id
       ORDER BY s.created_at DESC LIMIT 300`
    );
    return { success: true, data: { slips: rows } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Put('admin/payment-slips/:id/status')
  async setSlipStatus(@Param('id') id: string, @Body() body: any) {
    const status = (body.status||'').toString();
    if (!['pending','verified','rejected'].includes(status)) return { success: false, message: 'Invalid status' };
    await this.db.execute('UPDATE payment_slips SET status=?, admin_notes=? WHERE id=?', [status, body.admin_notes||null, Number(id)]);
    return { success: true, message: 'Updated' };
  }
}
