import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators';
import { DatabaseService } from '../../database/database.service';
import { AddressDto } from '../../common/dtos';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  private readonly locationCache = new Map<string, { expiresAt: number; values: string[] }>();

  constructor(private db: DatabaseService) {}

  private async locationList(key: string, path: string, payload: Record<string, string>, field: string) {
    const cached = this.locationCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.values;
    try {
      const response = await fetch(`https://countriesnow.space/api/v0.1/countries/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return [];
      const result = await response.json() as any;
      const raw = result?.data?.[field];
      const values = Array.isArray(raw)
        ? raw.map((item: any) => typeof item === 'string' ? item : item?.name).filter((value: any): value is string => typeof value === 'string' && value.trim().length > 0)
        : [];
      values.sort((a, b) => a.localeCompare(b));
      this.locationCache.set(key, { values, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
      return values;
    } catch {
      return [];
    }
  }

  @Get('countries')
  countries() {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    const excludedAliases = new Set(['AN','BU','CS','DD','DY','FX','HV','NH','RH','SU','TP','UK','VD','YD','YU','ZR','EU','EZ','QO','UN','XA','XB','ZZ']);
    const seen = new Set<string>();
    const countries: Array<{ code: string; name: string }> = [];
    for (let first = 65; first <= 90; first++) {
      for (let second = 65; second <= 90; second++) {
        const code = String.fromCharCode(first, second);
        if (excludedAliases.has(code)) continue;
        const name = names.of(code);
        if (!name || name === code || seen.has(name)) continue;
        seen.add(name);
        countries.push({ code, name });
      }
    }
    countries.sort((a, b) => a.name.localeCompare(b.name));
    return { success: true, data: { countries } };
  }

  @Get('states')
  async states(@Query('country') country = '') {
    const name = country.trim();
    if (!name) return { success: true, data: { states: [] } };
    const states = await this.locationList(`states:${name.toLowerCase()}`, 'states', { country: name }, 'states');
    return { success: true, data: { states } };
  }

  @Get('cities')
  async cities(@Query('country') country = '', @Query('state') state = '') {
    const countryName = country.trim();
    const stateName = state.trim();
    if (!countryName || !stateName) return { success: true, data: { cities: [] } };
    const cities = await this.locationList(`cities:${countryName.toLowerCase()}:${stateName.toLowerCase()}`, 'state/cities', { country: countryName, state: stateName }, 'cities');
    return { success: true, data: { cities } };
  }

  @Get('my')
  async my(@CurrentUser() user: any) {
    const rows = await this.db.query('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id DESC', [user.id]);
    return { success: true, data: { addresses: rows } };
  }

  @HttpCode(HttpStatus.OK)
  @Post()
  async create(@CurrentUser() user: any, @Body() b: AddressDto) {
    if (b.is_default) await this.db.execute('UPDATE addresses SET is_default=0 WHERE user_id=?', [user.id]);
    const r = await this.db.execute('INSERT INTO addresses (user_id,street,city,state,zip_code,country,is_default) VALUES (?,?,?,?,?,?,?)',
      [user.id, b.street||'', b.city||'', b.state||'', b.zip_code||'', b.country||'Rwanda', b.is_default?1:0]);
    return { success: true, data: { id: r.insertId } };
  }

  @Put(':id')
  async update(@CurrentUser() user: any, @Param('id') id: string, @Body() b: AddressDto) {
    if (b.is_default) await this.db.execute('UPDATE addresses SET is_default=0 WHERE user_id=?', [user.id]);
    await this.db.execute('UPDATE addresses SET street=?,city=?,state=?,zip_code=?,country=?,is_default=? WHERE id=? AND user_id=?',
      [b.street||'', b.city||'', b.state||'', b.zip_code||'', b.country||'Rwanda', b.is_default?1:0, Number(id), user.id]);
    return { success: true };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    await this.db.execute('DELETE FROM addresses WHERE id=? AND user_id=?', [Number(id), user.id]);
    return { success: true };
  }
}
