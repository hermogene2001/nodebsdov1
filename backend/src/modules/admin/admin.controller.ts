import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(private db: DatabaseService) {}

  @Get('dashboard')
  async dashboard() {
    const users = await this.db.queryOne('SELECT COUNT(*) as c FROM users');
    const products = await this.db.queryOne('SELECT COUNT(*) as c FROM products');
    const orders = await this.db.queryOne('SELECT COUNT(*) as c FROM orders');
    const streams = await this.db.queryOne("SELECT COUNT(*) as c FROM live_streams WHERE status IN ('live','active','started')");
    return { success: true, data: { counts: { users: Number(users?.c||0), products: Number(products?.c||0), orders: Number(orders?.c||0), live_streams: Number(streams?.c||0) } } };
  }

  @Get('users')
  async users() {
    const rows = await this.db.query('SELECT id, first_name, last_name, email, phone, role, status, created_at FROM users ORDER BY created_at DESC LIMIT 300');
    return { success: true, data: { users: rows } };
  }

  @Put('users/:id/status')
  async updateUserStatus(@Param('id') id: string, @Body() body: any) {
    const status = (body.status || '').toString();
    if (!['active','inactive','pending'].includes(status)) return { success: false, message: 'Invalid status' };
    await this.db.execute('UPDATE users SET status=? WHERE id=?', [status, Number(id)]);
    return { success: true, message: 'User status updated' };
  }

  @Get('orders')
  async orders() {
    const rows = await this.db.query(
      `SELECT o.*, u.first_name, u.last_name, u.email FROM orders o
       LEFT JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 300`
    );
    return { success: true, data: { orders: rows } };
  }

  @Get('categories')
  async categories() {
    const rows = await this.db.query('SELECT * FROM categories ORDER BY id DESC');
    return { success: true, data: { categories: rows } };
  }
}
