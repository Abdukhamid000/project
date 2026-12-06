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
      name: 'telegram-bot',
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
      // REVIEW: with OTP_CHANNEL=sms this provides '' as the sender, so the app boots
      // fine and then crashes with "this.sender.send is not a function" on the first
      // request. Until SmsOtpSender exists, throw here instead, so a misconfiguration
      // fails at startup, not on a user's request.
      useFactory: (cfg: ConfigService, tg: TelegramOtpSender) =>
        cfg.getOrThrow('OTP_CHANNEL') === 'telegram' ? tg : '',
    },
  ],
})
export class OtpModule {}
