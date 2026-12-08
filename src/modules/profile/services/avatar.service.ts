import { Injectable, BadRequestException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { join, basename } from 'node:path';
import sharp from 'sharp';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class AvatarService {
  private readonly directory = join(process.cwd(), 'uploads', 'avatars');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async upload(userId: string, file: Express.Multer.File) {
    if (!file?.buffer) {
      throw new BadRequestException('Avatar is required.');
    }

    let image: Buffer;

    try {
      const source = sharp(file.buffer, {
        limitInputPixels: 20_000_000,
      });

      const metadata = await source.metadata();

      if (!['jpeg', 'png', 'webp'].includes(metadata.format ?? '')) {
        throw new Error('Unsupported format');
      }

      image = await source
        .rotate()
        .resize(512, 512, { fit: 'cover' })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      throw new BadRequestException('Invalid image file.');
    }

    await mkdir(this.directory, { recursive: true });

    const filename = `${randomUUID()}.webp`;
    const filePath = join(this.directory, filename);

    const appUrl = this.config.getOrThrow<string>('APP_URL').replace(/\/$/, '');

    const avatarUrl = `${appUrl}/uploads/avatars/${filename}`;

    await sharp(image).toFile(filePath);

    let previousAvatar: string | null;

    try {
      previousAvatar = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { avatarUrl: true },
        });

        await tx.user.update({
          where: { id: userId },
          data: { avatarUrl },
        });

        return user.avatarUrl;
      });
    } catch (error) {
      await unlink(filePath).catch(() => undefined);
      throw error;
    }

    await this.removeLocalFile(previousAvatar);

    return { avatarUrl };
  }

  async remove(userId: string) {
    const previousAvatar = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { avatarUrl: true },
      });

      await tx.user.update({
        where: { id: userId },
        data: { avatarUrl: null },
      });

      return user.avatarUrl;
    });

    await this.removeLocalFile(previousAvatar);

    return { avatarUrl: null };
  }

  private async removeLocalFile(avatarUrl: string | null) {
    if (!avatarUrl) return;

    const appUrl = this.config.getOrThrow<string>('APP_URL').replace(/\/$/, '');

    const prefix = `${appUrl}/uploads/avatars/`;

    if (!avatarUrl.startsWith(prefix)) return;

    const filename = basename(avatarUrl);

    if (!/^[a-f0-9-]{36}\.webp$/i.test(filename)) return;

    await unlink(join(this.directory, filename)).catch(() => undefined);
  }
}
