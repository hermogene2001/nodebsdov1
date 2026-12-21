import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CartAddDto {
  @Type(() => Number) @IsInt() @Min(1) product_id: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) quantity?: number;
}
export class CartRemoveDto {
  @IsOptional() @Type(() => Number) @IsInt() product_id?: number;
  @IsOptional() @Type(() => Number) @IsInt() cart_item_id?: number;
}
export class OrderCreateDto {
  @IsBoolean() terms_accepted: boolean;
  @IsString() @IsIn(['2026-12-19']) terms_version: string;
  @IsOptional() @Type(() => Number) @IsInt() product_id?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) quantity?: number;
  @IsOptional() items?: Array<{ product_id: number; quantity?: number }>;
}
export class AddressDto {
  @IsString() street: string;
  @IsString() city: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() zip_code?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() is_default?: any;
}
export class WithdrawalRequestDto {
  @Type(() => Number) @IsNumber() @Min(1) amount: number;
  @IsOptional() @IsString() payment_method?: string;
  @IsString() payment_details: string;
}
export class ChangePasswordDto {
  @IsString() current_password: string;
  @IsString() new_password: string;
}


export class InquiryCreateDto {
  @IsBoolean() consent_confirmed: boolean;
  @IsString() @IsIn(['2026-12-19']) consent_version: string;
  @Type(() => Number) @IsInt() @Min(1) product_id: number;
  @IsString() subject: string;
  @IsString() message: string;
}

export class MessageSendDto {
  @IsString() message: string;
}

export class LiveStartDto {
  @IsString() title: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsInt() category_id?: number;
}

export class LiveChatDto {
  @IsOptional() @Type(() => Number) @IsInt() product_id?: number;
  @IsString() message: string;
}


export class ProductUpsertDto {
  @IsBoolean() rights_confirmed: boolean;
  @IsString() @IsIn(['2026-12-19']) rights_version: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() image_url?: string;
  @IsOptional() @Type(() => Number) @IsNumber() price?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stock?: number;
  @IsOptional() @IsString() @IsIn(['active','inactive','draft','sold']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() category_id?: number;
  @IsOptional() is_rental?: any;
  @IsOptional() @Type(() => Number) @IsNumber() rental_price_per_day?: number;
  @IsOptional() @Type(() => Number) @IsNumber() rental_price_per_week?: number;
  @IsOptional() @Type(() => Number) @IsNumber() rental_price_per_month?: number;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() country?: string;
}

export class CategoryDto {
  @IsString() name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsIn(['active','inactive']) status?: string;
}

export class CarouselDto {
  @IsString() title: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() image_path?: string;
  @IsOptional() @IsString() image_url?: string;
  @IsOptional() @IsString() link_url?: string;
  @IsOptional() @Type(() => Number) @IsInt() sort_order?: number;
  @IsOptional() is_active?: any;
}

export class SocialLinkDto {
  @IsString() name: string;
  @IsString() url: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() is_active?: any;
  @IsOptional() @Type(() => Number) @IsInt() sort_order?: number;
}

export class SupportLinkDto {
  @IsString() name: string;
  @IsString() url: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() is_active?: any;
  @IsOptional() @Type(() => Number) @IsInt() sort_order?: number;
}

export class SettingDto {
  @IsOptional() value?: any;
  @IsOptional() setting_value?: any;
  @IsOptional() @IsString() description?: string;
}


export class PaymentSlipDto {
  @Type(() => Number) @IsInt() @Min(1) product_id: number;
  @Type(() => Number) @IsNumber() @Min(0) amount: number;
  @IsString() slip_path: string;
  @IsOptional() @Type(() => Number) @IsNumber() verification_rate?: number;
}
