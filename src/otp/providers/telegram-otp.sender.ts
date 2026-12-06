import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HttpClient,
  HttpResponseError,
  InjectHttpClient,
} from '@nestjs/http-client';
import { OtpSender } from '../interfaces/otp-sender.interface.js';

@Injectable()
export class TelegramOtpSender implements OtpSender {
  private readonly logger = new Logger(TelegramOtpSender.name);
  constructor(
    private cfg: ConfigService,
    @InjectHttpClient('telegram-bot')
    private http: HttpClient,
  ) {}
  readonly channel = 'telegram';

  async send(phone: string, code: string) {
    const url = `/bot${this.cfg.getOrThrow('TELEGRAM_BOT_TOKEN')}/sendMessage`;

    try {
      await this.http.post(url, {
        json: {
          chat_id: this.cfg.getOrThrow('TELEGRAM_CHAT_ID'),
          text: `OTP for ${phone}: <code>${code}</code>`,
          parse_mode: 'HTML',
        },
      });
    } catch (e) {
      if (e instanceof HttpResponseError) {
        this.logger.error('Error sending OTP via Telegram:', e.status);
      }
      const reason =
        e instanceof HttpResponseError ? e.status : (e as Error).name;

      throw new Error(`Telegram sendMessage failed with ${reason}`);
    }
  }
}
