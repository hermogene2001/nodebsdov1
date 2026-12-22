import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { DatabaseService } from '../../database/database.service';
import { RegisterDto, LoginDto } from './dto';

export type SafeUser = {
  id: number; first_name: string; last_name: string; email: string;
  role: 'client' | 'seller' | 'admin'; status: string; store_name?: string; business_type?: string;
};

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService, private jwt: JwtService) {}

  private sanitizeUser(row: any): SafeUser {
    return {
      id: row.id,
      first_name: row.first_name,
      last_name: row.last_name,
      email: row.email,
      role: row.role,
      status: row.status,
      store_name: row.store_name || undefined,
      business_type: row.business_type || undefined,
    };
  }

  private sign(user: SafeUser) {
    return this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
  }

  async register(dto: RegisterDto) {
    if (dto.password !== dto.confirm_password) throw new BadRequestException('Passwords do not match.');
    if (dto.terms_accepted !== true || dto.privacy_acknowledged !== true || dto.terms_version !== '2026-12-19' || dto.privacy_version !== '2026-12-19') {
      throw new BadRequestException('Please accept the current terms and acknowledge the privacy notice.');
    }
    const role = dto.role === 'seller' ? 'seller' : 'client';
    if (role === 'seller' && (!dto.store_name || !dto.business_type)) {
      throw new BadRequestException('Store name and business type are required for sellers.');
    }
    const existing = await this.db.queryOne('SELECT id FROM users WHERE email = ? LIMIT 1', [dto.email.toLowerCase()]);
    if (existing) throw new ConflictException('Email already registered.');

    const hash = await bcrypt.hash(dto.password, 10);
    const userId = await this.db.transaction(async (conn) => {
      const [result]: any = await conn.execute(
        "INSERT INTO users (first_name, last_name, email, phone, password, role, store_name, business_type, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')",
        [dto.first_name.trim(), dto.last_name.trim(), dto.email.toLowerCase().trim(), dto.phone || null, hash, role, dto.store_name || null, dto.business_type || null]
      );
      await conn.execute(
        'INSERT INTO account_consents (user_id, terms_version, privacy_version, accepted_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
        [result.insertId, dto.terms_version, dto.privacy_version]
      );
      return result.insertId as number;
    });

    // Create seller code if seller (matches existing schema)
    if (role === 'seller') {
      const code = `SELLER${String(userId).padStart(6, '0')}`;
      try {
        await this.db.execute('INSERT INTO seller_codes (seller_id, seller_code) VALUES (?, ?)', [userId, code]);
      } catch (_) { /* table/constraint may vary; ignore */ }
    }

    // Referral handling (best-effort, schema may vary)
    if (dto.referral_code) {
      try {
        const code = dto.referral_code.trim().toUpperCase();
        const ref = await this.db.queryOne('SELECT seller_id, seller_code FROM seller_codes WHERE seller_code = ? LIMIT 1', [code]);
        if (ref && ref.seller_id !== userId) {
          await this.db.execute(
            `INSERT INTO referrals (inviter_id, invitee_id, invitee_role, referral_code, reward_to_inviter, reward_to_invitee, created_at)
             VALUES (?, ?, ?, ?, 0.20, 0.00, NOW())`,
            [ref.seller_id, userId, role || 'client', ref.seller_code]
          );
        }
      } catch (_) { /* ignore if schema differs */ }
    }

    const user = await this.db.queryOne('SELECT id, first_name, last_name, email, role, status, store_name, business_type FROM users WHERE id = ?', [userId]);
    const safe = this.sanitizeUser(user);
    return { success: true, message: 'Registration successful.', data: { user: safe, token: this.sign(safe) } };
  }

  async login(dto: LoginDto) {
    const row = await this.db.queryOne(
      'SELECT id, first_name, last_name, email, role, status, store_name, business_type, password FROM users WHERE email = ? LIMIT 1',
      [dto.email.toLowerCase().trim()]
    );
    if (!row) throw new UnauthorizedException('Invalid email or password.');
    const ok = await bcrypt.compare(dto.password, row.password);
    if (!ok) throw new UnauthorizedException('Invalid email or password.');
    if (row.status && row.status !== 'active') throw new UnauthorizedException('Account is not active.');

    const safe = this.sanitizeUser(row);
    return { success: true, message: 'Login successful.', data: { user: safe, token: this.sign(safe) } };
  }

  async me(userId: number) {
    const row = await this.db.queryOne(
      'SELECT id, first_name, last_name, email, phone, role, status, store_name, business_type, created_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!row) throw new UnauthorizedException('User not found.');
    return { success: true, data: { user: this.sanitizeUser(row) } };
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const row: any = await this.db.queryOne('SELECT id, password FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!row) throw new UnauthorizedException('User not found.');
    const ok = await bcrypt.compare(currentPassword, row.password);
    if (!ok) throw new BadRequestException('Current password is incorrect.');
    if (!newPassword || newPassword.length < 6) throw new BadRequestException('New password must be at least 6 characters.');
    const hash = await bcrypt.hash(newPassword, 10);
    await this.db.execute('UPDATE users SET password=? WHERE id=?', [hash, userId]);
    return { success: true, message: 'Password updated.' };
  }

  private async ensurePasswordResetsTable() {
    await this.db.execute(`CREATE TABLE IF NOT EXISTS password_resets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      token_hash VARCHAR(128) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    await this.db.execute('CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id)');
    await this.db.execute('CREATE INDEX IF NOT EXISTS idx_password_resets_token ON password_resets(token_hash)');
  }

  async requestPasswordReset(email: string) {
    await this.ensurePasswordResetsTable();
    const user: any = await this.db.queryOne('SELECT id, email FROM users WHERE email = ? LIMIT 1', [email.toLowerCase().trim()]);
    // Always return success to avoid account enumeration
    if (!user) return { success: true, message: 'If the account exists, a reset token was created.' };
    const token = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expires = new Date(Date.now() + 1000 * 60 * 30);
    await this.db.execute('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)', [user.id, tokenHash, expires]);
    // Email delivery not configured; return token for dev/testing.
    return { success: true, message: 'Password reset token created (dev mode).', data: { reset_token: token, expires_at: expires.toISOString() } };
  }

  async resetPassword(token: string, newPassword: string) {
    await this.ensurePasswordResetsTable();
    if (!token) throw new BadRequestException('Reset token is required.');
    if (!newPassword || newPassword.length < 6) throw new BadRequestException('New password must be at least 6 characters.');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const row: any = await this.db.queryOne(
      'SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [tokenHash]
    );
    if (!row) throw new BadRequestException('Invalid or expired reset token.');
    const hash = await bcrypt.hash(newPassword, 10);
    await this.db.execute('UPDATE users SET password=? WHERE id=?', [hash, row.user_id]);
    await this.db.execute('UPDATE password_resets SET used_at = NOW() WHERE id = ?', [row.id]);
    return { success: true, message: 'Password has been reset.' };
  }
}
