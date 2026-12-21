import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsBoolean() terms_accepted: boolean;
  @IsBoolean() privacy_acknowledged: boolean;
  @IsString() @IsIn(['2026-12-19']) terms_version: string;
  @IsString() @IsIn(['2026-12-19']) privacy_version: string;
  @IsString() first_name: string;
  @IsString() last_name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(6) password: string;
  @IsString() @MinLength(6) confirm_password: string;
  @IsOptional() @IsIn(['client', 'seller']) role?: 'client' | 'seller';
  @IsOptional() @IsString() store_name?: string;
  @IsOptional() @IsString() business_type?: string;
  @IsOptional() @IsString() referral_code?: string;
  @IsOptional() @IsString() phone?: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
