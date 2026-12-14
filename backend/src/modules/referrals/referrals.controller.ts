import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';
import { WithdrawalRequestDto } from '../../common/dtos';

@Controller()
export class ReferralsController {
  constructor(private db: DatabaseService) {}

  @UseGuards(JwtAuthGuard)
  @Get('referrals/my')
  async my(@CurrentUser() user: any) {
    const rows = await this.db.query(
      `SELECT r.*, u.first_name, u.last_name, u.email, u.role
       FROM referrals r LEFT JOIN users u ON u.id = r.invitee_id
       WHERE r.inviter_id = ? ORDER BY r.created_at DESC LIMIT 200`,
      [user.id]
    );
    const codeRow = await this.db.queryOne('SELECT seller_code FROM seller_codes WHERE seller_id = ? LIMIT 1', [user.id]);
    return { success: true, data: { referrals: rows, seller_code: codeRow?.seller_code || null } };
  }

  @UseGuards(JwtAuthGuard)
  @Get('wallet/me')
  async myWallet(@CurrentUser() user: any) {
    const row = await this.db.queryOne('SELECT * FROM user_wallets WHERE user_id = ? LIMIT 1', [user.id]);
    return { success: true, data: { wallet: row || { user_id: user.id, balance: 0 } } };
  }

  @UseGuards(JwtAuthGuard)
  @Get('withdrawals/my')
  async myWithdrawals(@CurrentUser() user: any) {
    const rows = await this.db.query('SELECT * FROM withdrawal_requests WHERE seller_id = ? ORDER BY created_at DESC LIMIT 200', [user.id]);
    return { success: true, data: { withdrawals: rows } };
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('withdrawals/request')
  async requestWithdrawal(@CurrentUser() user: any, @Body() body: WithdrawalRequestDto) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return { success: false, message: 'Invalid amount' };
    const method = (body.payment_method || '').toString().slice(0, 50) || 'mobile_money';
    const details = (body.payment_details || '').toString();
    if (!details) return { success: false, message: 'payment_details is required' };
    const wallet: any = await this.db.queryOne('SELECT balance FROM user_wallets WHERE user_id = ? LIMIT 1', [user.id]);
    const balance = Number(wallet?.balance || 0);
    if (amount > balance) return { success: false, message: 'Insufficient wallet balance' };
    await this.db.execute(
      'INSERT INTO withdrawal_requests (seller_id, amount, payment_method, payment_details, status, created_at) VALUES (?, ?, ?, ?, "pending", NOW())',
      [user.id, amount.toFixed(2), method, details]
    );
    return { success: true, message: 'Withdrawal request submitted' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/withdrawals')
  async adminWithdrawals() {
    const rows = await this.db.query(
      `SELECT w.*, u.first_name, u.last_name, u.email FROM withdrawal_requests w
       LEFT JOIN users u ON u.id=w.seller_id ORDER BY w.created_at DESC LIMIT 300`
    );
    return { success: true, data: { withdrawals: rows } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/withdrawals/:id/status')
  async setWithdrawalStatus(@CurrentUser() _user: any, @Body() body: any) {
    // handled via param in path through body fallback - kept simple
    return { success: false, message: 'Use PUT /admin/withdrawals/:id/status' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/withdrawals/update')
  async updateWithdrawal(@Body() body: any) {
    const id = Number(body.id);
    const status = (body.status || '').toString();
    if (!['pending','approved','rejected'].includes(status)) return { success: false, message: 'Invalid status' };

    await this.db.transaction(async (conn) => {
      const [rows]: any = await conn.execute('SELECT * FROM withdrawal_requests WHERE id=? LIMIT 1 FOR UPDATE', [id]);
      const row = (rows as any[])[0];
      if (!row) throw new Error('Not found');
      await conn.execute('UPDATE withdrawal_requests SET status=?, admin_notes=?, processed_at=NOW() WHERE id=?', [status, body.admin_notes || null, id]);
      if (status === 'approved' && row.status !== 'approved') {
        await conn.execute('UPDATE user_wallets SET balance = GREATEST(0, balance - ?) WHERE user_id=?', [Number(row.amount), row.seller_id]);
      }
    });

    return { success: true, message: 'Withdrawal updated' };
  }
}
