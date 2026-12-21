import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { ProductUpsertDto } from '../../common/dtos';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';

@Controller('products')
export class ProductsController {
  constructor(private db: DatabaseService) {}

  @Get('list')
  async list(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('category_id') categoryId?: string,
    @Query('category') categoryName?: string,
    @Query('q') q?: string,
    @Query('search') search?: string,
    @Query('seller_id') sellerId?: string,
    @Query('type') type?: string,
    @Query('location') location?: string,
    @Query('min_price') minPrice?: string,
    @Query('max_price') maxPrice?: string,
  ) {
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (p - 1) * l;
    const where: string[] = ["p.status = 'active'"];
    const params: any[] = [];
    const term = (q || search || '').trim();
    if (categoryId) { where.push('p.category_id = ?'); params.push(Number(categoryId)); }
    else if (categoryName) { where.push('c.name = ?'); params.push(categoryName.trim()); }
    if (sellerId) { where.push('p.seller_id = ?'); params.push(Number(sellerId)); }
    if (term) { where.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(`%${term}%`, `%${term}%`); }
    if (location) { where.push('(p.city LIKE ? OR p.address LIKE ? OR p.country LIKE ?)'); params.push(`%${location}%`, `%${location}%`, `%${location}%`); }
    if (minPrice) { where.push('p.price >= ?'); params.push(Number(minPrice)); }
    if (maxPrice) { where.push('p.price <= ?'); params.push(Number(maxPrice)); }
    if (type === 'rental') { where.push('(p.is_rental = 1 OR p.product_type = \'rental\')'); }
    if (type === 'regular') { where.push('(p.is_rental = 0 OR p.is_rental IS NULL)'); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await this.db.query(
      `SELECT p.id, p.seller_id, p.category_id, p.name, p.description, p.image_url, p.price, p.stock, p.status,
              p.is_rental, p.product_type, p.rental_price_per_day, p.rental_price_per_week, p.rental_price_per_month,
              p.city, p.address, p.state, p.country, p.created_at, p.city AS location,
              c.name AS category_name,
              u.first_name as seller_first_name, u.last_name as seller_last_name, u.store_name
       FROM products p
       LEFT JOIN users u ON u.id = p.seller_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, l, offset]
    );
    const countRow: any = await this.db.queryOne(
      `SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`,
      params
    );
    const pagination = { page: p, limit: l, total: Number(countRow?.total || 0) };
    return {
      success: true,
      data: { products: rows, pagination },
      // legacy mobile contract
      products: rows,
      total_items: pagination.total,
    };
  }

  @Get('detail')
  async detail(@Query('id') id: string) {
    const row = await this.db.queryOne(
      `SELECT p.*, u.first_name as seller_first_name, u.last_name as seller_last_name, u.store_name, u.email as seller_email
       FROM products p LEFT JOIN users u ON u.id = p.seller_id WHERE p.id = ? LIMIT 1`,
      [Number(id)]
    );
    if (!row) return { success: false, message: 'Product not found' };
    return { success: true, data: { product: row }, product: row };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @Get('mine')
  async mine(@CurrentUser() user: any) {
    const rows = await this.db.query('SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC', [user.id]);
    return { success: true, data: { products: rows } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @HttpCode(HttpStatus.OK)
  @Post()
  async create(@CurrentUser() user: any, @Body() body: ProductUpsertDto) {
    if (body.rights_confirmed !== true || body.rights_version !== '2026-12-19') throw new ForbiddenException('Please confirm you have rights to this listing content.');
    const name = (body.name || '').toString().trim();
    const price = Number(body.price);
    if (!name || !Number.isFinite(price)) return { success: false, message: 'name and price are required' };
    const res = await this.db.execute(
      `INSERT INTO products (seller_id, category_id, name, description, image_url, price, stock, status, is_rental, rental_price_per_day, rental_price_per_week, rental_price_per_month, city, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        body.category_id ? Number(body.category_id) : null,
        name,
        body.description || null,
        body.image_url || null,
        price,
        Number(body.stock || 0),
        body.status || 'active',
        body.is_rental ? 1 : 0,
        body.rental_price_per_day ? Number(body.rental_price_per_day) : null,
        body.rental_price_per_week ? Number(body.rental_price_per_week) : null,
        body.rental_price_per_month ? Number(body.rental_price_per_month) : null,
        body.city || null,
        body.country || null,
      ]
    );
    await this.db.execute('INSERT INTO product_rights_acceptances (product_id, user_id, rights_version, accepted_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)', [res.insertId, user.id, body.rights_version]);
    return { success: true, message: 'Product created', data: { id: res.insertId } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @Put(':id')
  async update(@CurrentUser() user: any, @Param('id') id: string, @Body() body: ProductUpsertDto) {
    if (body.rights_confirmed !== true || body.rights_version !== '2026-12-19') throw new ForbiddenException('Please confirm you have rights to this listing content.');
    const existing: any = await this.db.queryOne('SELECT id, seller_id FROM products WHERE id = ? LIMIT 1', [Number(id)]);
    if (!existing) return { success: false, message: 'Product not found' };
    if (user.role !== 'admin' && existing.seller_id !== user.id) throw new ForbiddenException('Not your product');
    await this.db.execute(
      `UPDATE products SET name=?, description=?, image_url=?, price=?, stock=?, status=?, category_id=?, is_rental=?, rental_price_per_day=?, rental_price_per_week=?, rental_price_per_month=?, city=?, country=? WHERE id=?`,
      [
        (body.name || '').toString().trim(),
        body.description || null,
        body.image_url || null,
        Number(body.price || 0),
        Number(body.stock || 0),
        body.status || 'active',
        body.category_id ? Number(body.category_id) : null,
        body.is_rental ? 1 : 0,
        body.rental_price_per_day ? Number(body.rental_price_per_day) : null,
        body.rental_price_per_week ? Number(body.rental_price_per_week) : null,
        body.rental_price_per_month ? Number(body.rental_price_per_month) : null,
        body.city || null,
        body.country || null,
        Number(id),
      ]
    );
    await this.db.execute('INSERT INTO product_rights_acceptances (product_id, user_id, rights_version, accepted_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)', [Number(id), user.id, body.rights_version]);
    return { success: true, message: 'Product updated' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @Delete(':id')
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    const existing: any = await this.db.queryOne('SELECT id, seller_id FROM products WHERE id = ? LIMIT 1', [Number(id)]);
    if (!existing) return { success: false, message: 'Product not found' };
    if (user.role !== 'admin' && existing.seller_id !== user.id) throw new ForbiddenException('Not your product');
    await this.db.execute('DELETE FROM products WHERE id = ?', [Number(id)]);
    return { success: true, message: 'Product deleted' };
  }

  @Get(':id')
  async detailById(@Param('id') id: string) {
    return this.detail(id);
  }
}
