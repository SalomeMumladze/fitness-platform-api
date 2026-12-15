import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { StorageModule } from '../storage.module';
import { StorageService } from '../storage.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    StorageModule,
  ],
})
class StorageTestModule {}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(StorageTestModule, {
    abortOnError: false,
  });

  try {
    const storage = app.get(StorageService);

    const slug = process.argv[2];

    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error('Valid exercise slug is required.');
    }

    const directory = resolve(process.cwd(), 'media/test');

    const [imageBuffer, videoBuffer] = await Promise.all([
      readFile(resolve(directory, 'thumbnail.png')),
      readFile(resolve(directory, 'demonstration.mp4')),
    ]);

    const [image, video] = await Promise.all([
      storage.uploadImage({
        key: `exercises/${slug}/thumbnail.webp`,
        body: imageBuffer,
      }),

      storage.uploadVideo(`exercises/${slug}/demonstration.mp4`, videoBuffer),
    ]);

    console.log({
      slug,
      thumbnailUrl: image.url,
      videoUrl: video.url,
    });
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  console.error('Storage test failed:', error);
  process.exitCode = 1;
});
