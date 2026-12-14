import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, CurrentUser } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';

@Controller('seller')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('seller', 'admin')
export class SellerController {
  constructor(private db: DatabaseService) {}
  @Get('dashboard') async dashboard(@CurrentUser() user: any) {
    const products = await this.db.queryOne('SELECT COUNT(*) as c FROM products WHERE seller_id = ?', [user.id]);
    const orders = await this.db.queryOne(
      `SELECT COUNT(*) as c FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE p.seller_id = ?`, [user.id]
    );
    return { success: true, data: { counts: { products: Number(products?.c||0), orders: Number(orders?.c||0) } } };
  }
  @Get('products') async products(@CurrentUser() user: any) {
    const rows = await this.db.query('SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC LIMIT 200', [user.id]);
    return { success: true, data: { products: rows } };
  }
  @Get('orders') async orders(@CurrentUser() user: any) {
    const rows = await this.db.query(
      `SELECT oi.*, o.order_number, o.status as order_status, o.created_at as order_date, p.name as product_name
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
       WHERE p.seller_id = ? ORDER BY o.created_at DESC LIMIT 200`, [user.id]
    );
    return { success: true, data: { orders: rows } };
  }
  @Get('inquiries') async inquiries(@CurrentUser() user: any) {
    const rows = await this.db.query(
      `SELECT i.*, p.name as product_name, p.name AS subject FROM inquiries i JOIN products p ON p.id=i.product_id WHERE i.seller_id = ? ORDER BY i.created_at DESC LIMIT 200`,
      [user.id]
    );
    return { success: true, data: { inquiries: rows } };
  }
}
