import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeout } from 'node:timers/promises';

import {
  TRANSLATION_CONFIG,
  TRANSLATION_LANGUAGE_MAP,
} from '../translation.constants';

import type {
  GoogleTranslationResponse,
  TranslationOptions,
  TranslationProvider,
} from '../translation.types';

@Injectable()
export class GoogleTranslationProvider implements TranslationProvider {
  constructor(private readonly configService: ConfigService) {}

  async translate(
    texts: string[],
    options: TranslationOptions,
  ): Promise<string[]> {
    if (!texts.length) return [];

    if (options.sourceLanguage === options.targetLanguage) {
      return texts;
    }

    for (
      let attempt = 0;
      attempt <= TRANSLATION_CONFIG.MAX_RETRIES;
      attempt++
    ) {
      try {
        return await this.translateOnce(texts, options);
      } catch (error: unknown) {
        const retryable = this.isRetryable(error);

        if (!retryable || attempt === TRANSLATION_CONFIG.MAX_RETRIES) {
          throw error;
        }

        const delay = TRANSLATION_CONFIG.RETRY_DELAY * 2 ** attempt;

        console.warn(
          `[Translation] Retry ${attempt + 1}/${TRANSLATION_CONFIG.MAX_RETRIES} in ${delay}ms.`,
        );

        await setTimeout(delay);
      }
    }

    throw new Error('Translation retries exhausted.');
  }

  private async translateOnce(
    texts: string[],
    options: TranslationOptions,
  ): Promise<string[]> {
    const apiKey = this.configService.getOrThrow<string>(
      'GOOGLE_TRANSLATION_API_KEY',
    );

    const response = await fetch(TRANSLATION_CONFIG.GOOGLE_API_URL, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },

      body: JSON.stringify({
        q: texts,
        source: TRANSLATION_LANGUAGE_MAP[options.sourceLanguage],
        target: TRANSLATION_LANGUAGE_MAP[options.targetLanguage],
        format: 'text',
      }),

      signal: AbortSignal.timeout(TRANSLATION_CONFIG.REQUEST_TIMEOUT),
    });

    if (!response.ok) {
      throw new Error(`Google Translation failed: HTTP ${response.status}`);
    }

    const result = (await response.json()) as GoogleTranslationResponse;

    const translations = result.data?.translations;

    if (
      !Array.isArray(translations) ||
      translations.length !== texts.length ||
      translations.some((item) => typeof item?.translatedText !== 'string')
    ) {
      throw new Error('Invalid Google Translation response.');
    }

    return translations.map(({ translatedText }) => translatedText);
  }

  private isRetryable(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    return (
      error.name === 'TimeoutError' ||
      error.name === 'AbortError' ||
      error instanceof TypeError ||
      /HTTP (429|5\d{2})\b/.test(error.message)
    );
  }
}
