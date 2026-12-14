import { BadRequestException, Body, ConflictException, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { DatabaseService } from '../../database/database.service';

@Controller('users')
export class UsersController {
  constructor(private db: DatabaseService) {}

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async profile(@CurrentUser() user: any) {
    const row = await this.db.queryOne(
      'SELECT id, first_name, last_name, email, phone, role, status, store_name, business_type, created_at FROM users WHERE id = ? LIMIT 1',
      [user.id]
    );
    return { success: true, data: { user: row } };
  }

  @UseGuards(JwtAuthGuard)
  @Put('profile')
  async updateProfile(@CurrentUser() user: any, @Body() body: any) {
    const firstName = typeof body.first_name === 'string' ? body.first_name.trim() : '';
    const lastName = typeof body.last_name === 'string' ? body.last_name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter your first name, last name, and a valid email address.');
    }
    const existing = await this.db.queryOne('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1', [email, user.id]);
    if (existing) throw new ConflictException('That email address is already in use.');
    const current = await this.db.queryOne('SELECT role FROM users WHERE id = ? LIMIT 1', [user.id]);
    const storeName = typeof body.store_name === 'string' ? body.store_name.trim() : '';
    const businessType = typeof body.business_type === 'string' ? body.business_type.trim() : '';
    if (current?.role === 'seller' && (!storeName || !businessType)) {
      throw new BadRequestException('Store name and business type are required for seller accounts.');
    }
    await this.db.execute(
      'UPDATE users SET first_name=?, last_name=?, email=?, phone=?, store_name=CASE WHEN role = ? THEN ? ELSE store_name END, business_type=CASE WHEN role = ? THEN ? ELSE business_type END WHERE id=?',
      [firstName, lastName, email, phone || null, 'seller', storeName, 'seller', businessType, user.id]
    );
    const row = await this.db.queryOne(
      'SELECT id, first_name, last_name, email, phone, role, status, store_name, business_type, created_at FROM users WHERE id = ? LIMIT 1',
      [user.id]
    );
    return { success: true, data: { user: row } };
  }
}
