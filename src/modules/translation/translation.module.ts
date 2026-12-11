import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from '../../prisma/prisma.module';

import { TranslationService } from './translation.service';

import { GoogleTranslationProvider } from './providers/google-translation.provider';

@Module({
  imports: [ConfigModule, PrismaModule],

  providers: [TranslationService, GoogleTranslationProvider],

  exports: [TranslationService],
})
export class TranslationModule {}
