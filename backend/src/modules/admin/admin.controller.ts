import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, Put, Req, UseGuards } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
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
    const rows = await this.db.query('SELECT id, first_name, last_name, email, phone, account_number, role, store_name, business_type, status, created_at FROM users ORDER BY created_at DESC LIMIT 300');
    return { success: true, data: { users: rows } };
  }

  @Put('users/:id')
  async updateUser(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const userId = Number(id);
    const existing: any = await this.db.queryOne('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!existing) throw new NotFoundException('User not found');

    const first_name = (body.first_name ?? existing.first_name ?? '').toString().trim();
    const last_name = (body.last_name ?? existing.last_name ?? '').toString().trim();
    const email = (body.email ?? existing.email ?? '').toString().trim().toLowerCase();
    const phone = body.phone !== undefined ? (body.phone ? String(body.phone).trim() : null) : existing.phone;
    const account_number = body.account_number !== undefined ? (body.account_number ? String(body.account_number).trim() : null) : existing.account_number;
    const store_name = body.store_name !== undefined ? (body.store_name ? String(body.store_name).trim() : null) : existing.store_name;
    const business_type = body.business_type !== undefined ? (body.business_type ? String(body.business_type).trim() : null) : existing.business_type;
    const role = (body.role ?? existing.role ?? 'client').toString();
    const status = (body.status ?? existing.status ?? 'active').toString();

    if (!first_name || !last_name) throw new BadRequestException('First and last name are required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Valid email is required');
    if (!['client', 'seller', 'admin'].includes(role)) throw new BadRequestException('Invalid role');
    if (!['active', 'inactive', 'pending'].includes(status)) throw new BadRequestException('Invalid status');

    // Prevent an admin from locking themselves out of the console.
    const actingAdminId = Number(req.user?.id ?? req.user?.sub);
    if (actingAdminId === userId && (role !== 'admin' || status !== 'active')) {
      throw new BadRequestException('You cannot remove your own admin access or deactivate your own account');
    }

    const duplicate: any = await this.db.queryOne('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1', [email, userId]);
    if (duplicate) throw new ConflictException('Email is already used by another user');

    let passwordHash = existing.password;
    if (body.password !== undefined && String(body.password).length > 0) {
      const password = String(body.password);
      if (password.length < 6) throw new BadRequestException('New password must be at least 6 characters');
      passwordHash = await bcrypt.hash(password, 10);
    }

    await this.db.execute(
      `UPDATE users SET first_name=?, last_name=?, email=?, phone=?, account_number=?, role=?, store_name=?, business_type=?, status=?, password=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [first_name, last_name, email, phone, account_number, role, store_name, business_type, status, passwordHash, userId]
    );
    return { success: true, message: 'User updated' };
  }

  @Put('users/:id/status')
  async updateUserStatus(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const status = (body.status || '').toString();
    if (!['active','inactive','pending'].includes(status)) throw new BadRequestException('Invalid status');
    const actingAdminId = Number(req.user?.id ?? req.user?.sub);
    if (actingAdminId === Number(id) && status !== 'active') {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    const res = await this.db.execute('UPDATE users SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', [status, Number(id)]);
    if (!res.affectedRows) throw new NotFoundException('User not found');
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

  @Get('products')
  async products() {
    const rows = await this.db.query(
      `SELECT p.id, p.seller_id, p.category_id, p.name, p.description, p.image_url, p.price, p.stock, p.status,
              p.is_rental, p.city, p.country, p.created_at, p.updated_at,
              c.name AS category_name,
              u.first_name AS seller_first_name, u.last_name AS seller_last_name, u.email AS seller_email, u.store_name
       FROM products p
       LEFT JOIN users u ON u.id = p.seller_id
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC
       LIMIT 500`
    );
    return { success: true, data: { products: rows } };
  }

  @Put('products/:id')
  async updateProduct(@Param('id') id: string, @Body() body: any) {
    const existing: any = await this.db.queryOne('SELECT id FROM products WHERE id = ? LIMIT 1', [Number(id)]);
    if (!existing) return { success: false, message: 'Product not found' };

    const name = (body.name ?? '').toString().trim();
    const price = Number(body.price);
    const stock = Math.max(0, parseInt(String(body.stock ?? 0), 10) || 0);
    const status = (body.status || 'active').toString();
    if (!name) return { success: false, message: 'Product name is required' };
    if (!Number.isFinite(price) || price < 0) return { success: false, message: 'Valid price is required' };
    if (!['active', 'inactive', 'draft', 'sold'].includes(status)) return { success: false, message: 'Invalid status' };

    await this.db.execute(
      `UPDATE products SET name=?, description=?, image_url=?, price=?, stock=?, status=?, category_id=?, is_rental=?, city=?, country=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [
        name,
        body.description ? String(body.description) : null,
        body.image_url ? String(body.image_url) : null,
        price,
        stock,
        status,
        body.category_id ? Number(body.category_id) : null,
        body.is_rental ? 1 : 0,
        body.city ? String(body.city) : null,
        body.country ? String(body.country) : null,
        Number(id),
      ]
    );
    return { success: true, message: 'Product updated' };
  }

  @Put('products/:id/status')
  async updateProductStatus(@Param('id') id: string, @Body() body: any) {
    const status = (body.status || '').toString();
    if (!['active', 'inactive', 'draft', 'sold'].includes(status)) return { success: false, message: 'Invalid status' };
    const res = await this.db.execute('UPDATE products SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', [status, Number(id)]);
    if (!res.affectedRows) return { success: false, message: 'Product not found' };
    return { success: true, message: 'Product status updated' };
  }

  @Delete('products/:id')
  async deleteProduct(@Param('id') id: string) {
    const res = await this.db.execute('DELETE FROM products WHERE id = ?', [Number(id)]);
    if (!res.affectedRows) return { success: false, message: 'Product not found' };
    return { success: true, message: 'Product deleted' };
  }
}
