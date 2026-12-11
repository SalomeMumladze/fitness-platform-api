import type { Language } from '../../generated/prisma/enums';

export interface TranslationOptions {
  sourceLanguage: Language;
  targetLanguage: Language;
}

export interface TranslationProvider {
  translate(texts: string[], options: TranslationOptions): Promise<string[]>;
}

export interface GoogleTranslationResponse {
  data: {
    translations: {
      translatedText: string;
      detectedSourceLanguage?: string;
    }[];
  };
}
