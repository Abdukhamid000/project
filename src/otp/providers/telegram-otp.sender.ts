import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient, InjectHttpClient } from '@nestjs/http-client';
import { OtpSender } from '../interfaces/otp-sender.interface.js';

@Injectable()
export class TelegramOtpSender implements OtpSender {
  constructor(
    private cfg: ConfigService,
    @InjectHttpClient()
    private http: HttpClient,
  ) {}
  readonly channel = 'telegram';

  async send(phone: string, code: string) {
    const url = `/bot${this.cfg.getOrThrow('TELEGRAM_BOT_TOKEN')}/sendMessage`;

    try {
      await this.http.post(url, {
        json: {
          chat_id: this.cfg.getOrThrow('TELEGRAM_CHAT_ID'),
          text: `OTP for ${phone}: <b>${code}</b>`,
          parse_mode: 'HTML',
        },
      });
    } catch (e) {
      console.error('Error sending OTP via Telegram:', e);
      throw new Error(`Telegram API error`);
    }
  }
}
