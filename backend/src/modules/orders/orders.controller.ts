import { Body, Controller, Get, HttpCode, HttpStatus, Param, Put, Post, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';
import { OrderCreateDto } from '../../common/dtos';

function makeOrderNumber() {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BSDO-${ymd}-${rand}`;
}

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private db: DatabaseService) {}

  @Get('my')
  async my(@CurrentUser() user: any) {
    const orders = await this.db.query(
      `SELECT o.* FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC LIMIT 200`,
      [user.id]
    );
    return { success: true, data: { orders } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin/list')
  async adminList() {
    const rows = await this.db.query(
      `SELECT o.*, u.first_name, u.last_name, u.email
       FROM orders o LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC LIMIT 300`
    );
    return { success: true, data: { orders: rows } };
  }

  @Get(':id')
  async detail(@CurrentUser() user: any, @Param('id') id: string) {
    const order: any = await this.db.queryOne('SELECT * FROM orders WHERE id = ? LIMIT 1', [Number(id)]);
    if (!order) return { success: false, message: 'Order not found' };
    if (user.role !== 'admin' && order.user_id !== user.id) {
      // allow seller if they own an item in this order
      const owns: any = await this.db.queryOne(
        `SELECT oi.id FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=? AND p.seller_id=? LIMIT 1`,
        [Number(id), user.id]
      );
      if (!owns) throw new ForbiddenException('Access denied');
    }
    const items = await this.db.query(
      `SELECT oi.*, p.name as product_name, p.image_url, p.seller_id
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [Number(id)]
    );
    return { success: true, data: { order, items } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'seller')
  @Put(':id/status')
  async updateStatus(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const status = (body.status || '').toString();
    const allowed = ['pending','processing','shipped','delivered','cancelled','completed'];
    if (!allowed.includes(status)) return { success: false, message: 'Invalid status' };
    const order: any = await this.db.queryOne('SELECT id FROM orders WHERE id = ? LIMIT 1', [Number(id)]);
    if (!order) return { success: false, message: 'Order not found' };
    if (user.role !== 'admin') {
      const owns: any = await this.db.queryOne(
        `SELECT oi.id FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=? AND p.seller_id=? LIMIT 1`,
        [Number(id), user.id]
      );
      if (!owns) throw new ForbiddenException('Access denied');
    }
    await this.db.execute('UPDATE orders SET status=? WHERE id=?', [status, Number(id)]);
    return { success: true, message: 'Order status updated' };
  }

  @HttpCode(HttpStatus.OK)
  @Post('create')
  async create(@CurrentUser() user: any, @Body() body: OrderCreateDto) {
    let items: Array<{ product_id: number; quantity: number }> = [];
    if (Array.isArray(body.items) && body.items.length) {
      items = body.items.map((it: any) => ({ product_id: Number(it.product_id), quantity: Math.max(1, Number(it.quantity || 1)) }));
    } else if (body.product_id) {
      items = [{ product_id: Number(body.product_id), quantity: Math.max(1, Number(body.quantity || 1)) }];
    }
    if (body.terms_accepted !== true || body.terms_version !== '2026-12-19') {
      throw new ForbiddenException('Please accept the current terms before placing your order.');
    }
    if (!items.length) return { success: false, message: 'No items provided' };

    const ids = items.map((i) => i.product_id);
    const placeholders = ids.map(() => '?').join(',');
    const orderNumber = makeOrderNumber();

    const result = await this.db.transaction(async (conn) => {
      const [prodRows]: any = await conn.execute(`SELECT id, price, stock, status, seller_id, name FROM products WHERE id IN (${placeholders}) FOR UPDATE`, ids);
      const map = new Map((prodRows as any[]).map((p: any) => [p.id, p]));

      let total = 0;
      for (const it of items) {
        const p: any = map.get(it.product_id);
        if (!p || p.status !== 'active') throw new Error(`Product ${it.product_id} not available`);
        if (Number(p.stock) < it.quantity) throw new Error(`Insufficient stock for ${p.name}`);
        total += Number(p.price) * it.quantity;
      }

      const [orderRes]: any = await conn.execute(
        'INSERT INTO orders (user_id, order_number, total_amount, status) VALUES (?, ?, ?, ?)',
        [user.id, orderNumber, total.toFixed(2), 'pending']
      );
      const orderId = orderRes.insertId;
      await conn.execute(
        'INSERT INTO order_consents (order_id, user_id, terms_version, consented_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
        [orderId, user.id, body.terms_version]
      );

      for (const it of items) {
        const p: any = map.get(it.product_id);
        await conn.execute(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderId, it.product_id, it.quantity, Number(p.price)]
        );
        await conn.execute('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?', [it.quantity, it.product_id, it.quantity]);
      }

      await conn.execute(`DELETE FROM cart_items WHERE user_id = ? AND product_id IN (${placeholders})`, [user.id, ...ids]);
      return { id: orderId, order_number: orderNumber, total_amount: total, status: 'pending' };
    });

    return {
      success: true,
      message: 'Order created successfully',
      data: { order: result },
      order: result,
    };
  }
}
