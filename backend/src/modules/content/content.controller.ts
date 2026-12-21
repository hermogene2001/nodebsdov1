import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';
import { DatabaseService } from '../../database/database.service';
import { CarouselDto, SocialLinkDto, SupportLinkDto, SettingDto } from '../../common/dtos';

@Controller()
export class ContentController {
  constructor(private db: DatabaseService) {}

  // Carousel (public list + admin CRUD)
  @Get('carousel')
  async carousel() {
    const rows = await this.db.query('SELECT * FROM carousel_items WHERE is_active=1 ORDER BY sort_order ASC, id DESC');
    return { success: true, data: { items: rows } };
  }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Get('admin/carousel')
  async adminCarousel() {
    const rows = await this.db.query('SELECT * FROM carousel_items ORDER BY sort_order ASC, id DESC');
    return { success: true, data: { items: rows } };
  }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/carousel')
  async createCarousel(@Body() b: CarouselDto) {
    const r = await this.db.execute('INSERT INTO carousel_items (title,description,image_path,link_url,sort_order,is_active) VALUES (?,?,?,?,?,?)',
      [b.title||'', b.description||null, b.image_path||b.image_url||null, b.link_url||null, Number(b.sort_order||0), b.is_active?1:0]);
    return { success: true, data: { id: r.insertId } };
  }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Put('admin/carousel/:id')
  async updateCarousel(@Param('id') id: string, @Body() b: CarouselDto) {
    await this.db.execute('UPDATE carousel_items SET title=?,description=?,image_path=?,link_url=?,sort_order=?,is_active=? WHERE id=?',
      [b.title||'', b.description||null, b.image_path||b.image_url||null, b.link_url||null, Number(b.sort_order||0), b.is_active?1:0, Number(id)]);
    return { success: true };
  }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Delete('admin/carousel/:id')
  async deleteCarousel(@Param('id') id: string) { await this.db.execute('DELETE FROM carousel_items WHERE id=?',[Number(id)]); return { success: true }; }

  // Settings
  @Get('settings')
  async settings() { const rows = await this.db.query('SELECT * FROM settings ORDER BY setting_key ASC'); return { success: true, data: { settings: rows } }; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Put('admin/settings/:key')
  async setSetting(@Param('key') key: string, @Body() b: SettingDto) {
    await this.db.execute(
      `INSERT INTO settings (setting_key, setting_value, description) VALUES (?, ?, ?)
       ON CONFLICT (setting_key) DO UPDATE SET setting_value=EXCLUDED.setting_value, description=COALESCE(EXCLUDED.description, settings.description)`,
      [key, b.value ?? b.setting_value ?? '', b.description || null]
    );
    return { success: true };
  }

  // Social links
  @Get('social-links')
  async socialLinks() { const rows = await this.db.query('SELECT * FROM social_links WHERE is_active=1 ORDER BY sort_order ASC, id ASC'); return { success: true, data: { links: rows } }; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Get('admin/social-links') async adminSocial() { return { success: true, data: { links: await this.db.query('SELECT * FROM social_links ORDER BY sort_order ASC, id ASC') } }; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/social-links') async createSocial(@Body() b: SocialLinkDto){ const r=await this.db.execute('INSERT INTO social_links (name,url,icon,is_active,sort_order) VALUES (?,?,?,?,?)',[b.name||'',b.url||'',b.icon||null,b.is_active?1:0,Number(b.sort_order||0)]); return {success:true,data:{id:r.insertId}}; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Put('admin/social-links/:id') async updateSocial(@Param('id') id:string,@Body() b: SocialLinkDto){ await this.db.execute('UPDATE social_links SET name=?,url=?,icon=?,is_active=?,sort_order=? WHERE id=?',[b.name||'',b.url||'',b.icon||null,b.is_active?1:0,Number(b.sort_order||0),Number(id)]); return {success:true}; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Delete('admin/social-links/:id') async delSocial(@Param('id') id:string){ await this.db.execute('DELETE FROM social_links WHERE id=?',[Number(id)]); return {success:true}; }

  // Support links
  @Get('support-links')
  async supportLinks() { const rows = await this.db.query('SELECT * FROM customer_support_links WHERE is_active=1 ORDER BY sort_order ASC, id ASC'); return { success: true, data: { links: rows } }; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Get('admin/support-links') async adminSupport() { return { success: true, data: { links: await this.db.query('SELECT * FROM customer_support_links ORDER BY sort_order ASC, id ASC') } }; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @Post('admin/support-links') async createSupport(@Body() b: SupportLinkDto){ const r=await this.db.execute('INSERT INTO customer_support_links (name,url,description,icon,is_active,sort_order) VALUES (?,?,?,?,?,?)',[b.name||'',b.url||'',b.description||null,b.icon||null,b.is_active?1:0,Number(b.sort_order||0)]); return {success:true,data:{id:r.insertId}}; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Put('admin/support-links/:id') async updateSupport(@Param('id') id:string,@Body() b: SupportLinkDto){ await this.db.execute('UPDATE customer_support_links SET name=?,url=?,description=?,icon=?,is_active=?,sort_order=? WHERE id=?',[b.name||'',b.url||'',b.description||null,b.icon||null,b.is_active?1:0,Number(b.sort_order||0),Number(id)]); return {success:true}; }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Delete('admin/support-links/:id') async delSupport(@Param('id') id:string){ await this.db.execute('DELETE FROM customer_support_links WHERE id=?',[Number(id)]); return {success:true}; }
}
