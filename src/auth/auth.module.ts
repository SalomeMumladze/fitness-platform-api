import { Module } from '@nestjs/common';

import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordService } from './services/password.service';
import { CaptchaService } from './services/captcha.service';

@Module({
  imports: [UsersModule],

  controllers: [AuthController],

  providers: [AuthService, PasswordService, CaptchaService],
})
export class AuthModule {}
