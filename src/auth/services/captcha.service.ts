import {
  Injectable,
  Logger,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
}

const TEST_SECRET_KEY = '1x0000000000000000000000000000000AA';

@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('TURNSTILE_SECRET_KEY').trim();

    const environment = config.getOrThrow<string>('NODE_ENV');

    if (environment === 'development' && this.secret !== TEST_SECRET_KEY) {
      throw new Error('Invalid development Turnstile secret key');
    }

    if (environment === 'production' && this.secret === TEST_SECRET_KEY) {
      throw new Error('Test CAPTCHA secret is forbidden in production');
    }

    this.logger.log(
      this.secret === TEST_SECRET_KEY
        ? 'Turnstile: TEST MODE'
        : 'Turnstile: LIVE MODE',
    );
  }

  async verify(token: string): Promise<void> {
    let response: Response;
    let result: TurnstileResponse;

    try {
      response = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          body: new URLSearchParams({
            secret: this.secret,
            response: token,
          }),
          signal: AbortSignal.timeout(10000),
        },
      );

      result = (await response.json()) as TurnstileResponse;
    } catch {
      this.logger.error('Turnstile request failed');

      throw new ServiceUnavailableException(
        'Captcha verification is temporarily unavailable',
      );
    }

    const errors = result['error-codes'] ?? [];

    if (
      response.status >= 500 ||
      response.status === 429 ||
      errors.includes('invalid-input-secret') ||
      errors.includes('missing-input-secret') ||
      errors.includes('internal-error')
    ) {
      this.logger.error(`Turnstile service error: ${errors.join(', ')}`);

      throw new ServiceUnavailableException(
        'Captcha verification is temporarily unavailable',
      );
    }

    if (!response.ok || result.success !== true) {
      this.logger.warn(`Captcha rejected: ${errors.join(', ')}`);

      throw new BadRequestException('Captcha verification failed');
    }
  }
}
