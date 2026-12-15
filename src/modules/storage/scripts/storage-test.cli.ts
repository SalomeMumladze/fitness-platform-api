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

    const directory = resolve(process.cwd(), 'media/test');

    const [imageBuffer, videoBuffer] = await Promise.all([
      readFile(resolve(directory, 'thumbnail.jpg')),
      readFile(resolve(directory, 'demonstration.mp4')),
    ]);

    const image = await storage.uploadImage({
      key: 'test/thumbnail.jpg',
      body: imageBuffer,
    });

    const video = await storage.uploadVideo(
      'test/demonstration.mp4',
      videoBuffer,
    );

    console.table([image, video]);

    console.log('\nImage URL:', image.url);
    console.log('Video URL:', video.url);

    console.log('\nStorage test completed successfully.');
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: unknown) => {
  console.error('Storage test failed:', error);
  process.exitCode = 1;
});
