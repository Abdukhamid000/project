import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@nestjs/http-client';
import { AuthModule } from '../auth/auth.module.js';
import { OTP_SENDER } from './interfaces/otp-sender.interface.js';
import { OtpController } from './otp.controller.js';
import { OtpService } from './otp.service.js';
import { TelegramOtpSender } from './providers/telegram-otp.sender.js';

@Module({
  imports: [
    HttpClientModule.register({
      timeout: '5s',
      baseUrl: 'https://api.telegram.org',
    }),
    AuthModule,
  ],
  controllers: [OtpController],
  providers: [
    OtpService,
    TelegramOtpSender,
    {
      provide: OTP_SENDER,
      inject: [ConfigService, TelegramOtpSender],
      useFactory: (cfg: ConfigService, tg: TelegramOtpSender) =>
        cfg.getOrThrow('OTP_CHANNEL') === 'telegram' ? tg : '',
    },
  ],
})
export class OtpModule {}
