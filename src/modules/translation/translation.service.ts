import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

import { PrismaService } from '../../prisma/prisma.service';

import { GoogleTranslationProvider } from './providers/google-translation.provider';

import { TRANSLATION_CONFIG } from './translation.constants';

import type { TranslationOptions } from './translation.types';

@Injectable()
export class TranslationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: GoogleTranslationProvider,
  ) {}

  private hash(text: string): string {
    return createHash('sha256').update(text).digest('hex');
  }

  async translate(text: string, options: TranslationOptions): Promise<string> {
    const [translation] = await this.translateBatch([text], options);

    return translation;
  }

  async translateBatch(
    texts: string[],
    options: TranslationOptions,
  ): Promise<string[]> {
    if (!texts.length) return [];

    if (options.sourceLanguage === options.targetLanguage) {
      return texts;
    }

    const normalized = texts.map((text) => text.trim());

    const uniqueTexts = [...new Set(normalized.filter(Boolean))];

    const results = new Map<string, string>();

    const hashes = uniqueTexts.map((text) => this.hash(text));

    const cached = await this.prisma.translationCache.findMany({
      where: {
        sourceHash: {
          in: hashes,
        },
        sourceLanguage: options.sourceLanguage,
        targetLanguage: options.targetLanguage,
      },
    });

    for (const item of cached) {
      results.set(item.sourceText, item.translatedText);
    }

    const missing = uniqueTexts.filter((text) => !results.has(text));

    for (
      let index = 0;
      index < missing.length;
      index += TRANSLATION_CONFIG.BATCH_SIZE
    ) {
      const batch = missing.slice(index, index + TRANSLATION_CONFIG.BATCH_SIZE);

      const translated = await this.provider.translate(batch, options);

      const records = batch.map((text, index) => ({
        sourceHash: this.hash(text),
        sourceText: text,
        translatedText: translated[index],
        sourceLanguage: options.sourceLanguage,
        targetLanguage: options.targetLanguage,
        provider: TRANSLATION_CONFIG.PROVIDER,
      }));

      await this.prisma.translationCache.createMany({
        data: records,
        skipDuplicates: true,
      });

      for (const record of records) {
        results.set(record.sourceText, record.translatedText);
      }
    }

    return normalized.map((text) => {
      if (!text) return '';

      const translation = results.get(text);

      if (translation === undefined) {
        throw new Error('Translation result is missing.');
      }

      return translation;
    });
  }
}
