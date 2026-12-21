import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, } from '../auth/decorators';
import { RolesGuard } from '../auth/roles.guard';

const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
const allowedTypes: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@Controller('uploads')
export class UploadsController {
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('seller', 'admin')
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_request, _file, callback) => {
          fs.mkdirSync(uploadsDir, { recursive: true });
          callback(null, uploadsDir);
        },
        filename: (_request, file, callback) => {
          const extension = allowedTypes[file.mimetype];
          callback(null, `${randomUUID()}${extension || ''}`);
        },
      }),
      limits: { fileSize: 8 * 1024 * 1024 },
      fileFilter: (_request, file, callback) => {
        if (!allowedTypes[file.mimetype]) {
          return callback(new BadRequestException('Only JPEG, PNG, and WebP images are allowed.'), false);
        }
        callback(null, true);
      },
    }),
  )
  uploadImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('An image file is required.');
    return { success: true, data: { path: `/uploads/${file.filename}` } };
  }
}
