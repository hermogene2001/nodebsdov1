import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { DatabaseService } from '../../database/database.service';
import { CartAddDto, CartRemoveDto } from '../../common/dtos';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private db: DatabaseService) {}

  @Get('list')
  async list(@CurrentUser() user: any) {
    const items = await this.db.query(
      `SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.image_url, p.stock, p.seller_id
       FROM cart_items c JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? ORDER BY c.created_at DESC`,
      [user.id]
    );
    const total = items.reduce((s: number, it: any) => s + Number(it.price) * Number(it.quantity), 0);
    return {
      success: true,
      data: { cart_items: items, total_items: items.length, total_amount: total },
      // legacy mobile contract
      cart_items: items,
      total_items: items.length,
      total_amount: total,
    };
  }

  @HttpCode(HttpStatus.OK)
  @Post('add')
  async add(@CurrentUser() user: any, @Body() body: CartAddDto) {
    const qty = Math.max(1, Number(body.quantity || 1));
    const product = await this.db.queryOne('SELECT id, stock, status FROM products WHERE id = ? LIMIT 1', [body.product_id]);
    if (!product || product.status !== 'active') return { success: false, message: 'Product not found' };
    await this.db.execute(
      `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
       ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [user.id, body.product_id, qty]
    );
    return { success: true, message: 'Added to cart' };
  }

  @HttpCode(HttpStatus.OK)
  @Post('remove')
  async remove(@CurrentUser() user: any, @Body() body: CartRemoveDto) {
    if (body.cart_item_id) {
      await this.db.execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [body.cart_item_id, user.id]);
    } else if (body.product_id) {
      await this.db.execute('DELETE FROM cart_items WHERE product_id = ? AND user_id = ?', [body.product_id, user.id]);
    }
    return { success: true, message: 'Removed from cart' };
  }

  @Delete('clear')
  async clear(@CurrentUser() user: any) {
    await this.db.execute('DELETE FROM cart_items WHERE user_id = ?', [user.id]);
    return { success: true, message: 'Cart cleared' };
  }
}
