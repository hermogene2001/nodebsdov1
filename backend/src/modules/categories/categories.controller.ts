import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, UseGuards } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { CategoryDto } from '../../common/dtos';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';

@Controller('categories')
export class CategoriesController {
  constructor(private db: DatabaseService) {}

  @Get('list')
  async list() {
    const rows = await this.db.query('SELECT * FROM categories ORDER BY name ASC');
    return { success: true, data: { categories: rows }, categories: rows };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post()
  async create(@Body() body: CategoryDto) {
    const name = (body.name || '').toString().trim();
    if (!name) return { success: false, message: 'name is required' };
    const res = await this.db.execute(
      'INSERT INTO categories (name, description, status) VALUES (?, ?, ?)',
      [name, body.description || null, body.status || 'active']
    );
    return { success: true, data: { id: res.insertId } };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: CategoryDto) {
    const name = (body.name || '').toString().trim();
    await this.db.execute(
      'UPDATE categories SET name=?, description=?, status=? WHERE id=?',
      [name, body.description || null, body.status || 'active', Number(id)]
    );
    return { success: true, message: 'Category updated' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.db.execute('DELETE FROM categories WHERE id=?', [Number(id)]);
    return { success: true, message: 'Category deleted' };
  }
}
