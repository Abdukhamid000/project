import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import crypto from 'node:crypto';
import { AuthService } from '../auth/auth.service.js';
import { otpCodesTable } from '../db/schema/otp-codes.js';
import {
  OTP_SENDER,
  type OtpSender,
} from './interfaces/otp-sender.interface.js';

@Injectable()
export class OtpService {
  private logger = new Logger(OtpService.name);
  constructor(
    @Inject(OTP_SENDER) private sender: OtpSender,
    private cfg: ConfigService,
    private authService: AuthService,
    @InjectDrizzle()
    private db: NodePgDatabase,
  ) {}

  hashCode(code: string, phone: string) {
    return crypto
      .createHmac('sha256', this.cfg.getOrThrow('OTP_SECRET'))
      .update(`${phone}:${code}`)
      .digest('hex');
  }

  generateOtp() {
    return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  async verifyOtp(phone: string, code: string) {
    const [row] = await this.db
      .update(otpCodesTable)
      .set({ attempts: sql`${otpCodesTable.attempts} + 1` })
      .where(
        and(
          eq(otpCodesTable.phone, phone),
          eq(otpCodesTable.used, false),
          gt(otpCodesTable.expiresAt, sql`now()`),
          lt(otpCodesTable.attempts, 5),
        ),
      )
      .returning({
        id: otpCodesTable.id,
        hashedCode: otpCodesTable.hashedCode,
      });

    if (!row) {
      throw new BadRequestException('Invalid or expired OTP code');
    }

    const hashedCode = this.hashCode(code, phone);
    if (
      !crypto.timingSafeEqual(
        Buffer.from(hashedCode, 'hex'),
        Buffer.from(row.hashedCode, 'hex'),
      )
    ) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    const [consumed] = await this.db
      .update(otpCodesTable)
      .set({ used: true })
      .where(
        and(
          eq(otpCodesTable.id, row.id),
          eq(otpCodesTable.used, false),
          eq(otpCodesTable.hashedCode, row.hashedCode), // prevent TOCTOU: don't burn a new code
        ),
      )
      .returning({ id: otpCodesTable.id });

    if (!consumed) {
      throw new BadRequestException('Invalid or expired OTP code');
    }

    return { token: await this.authService.signToken({ phone }) };
  }

  // REVIEW [HIGH]: SMS-pumping / cost abuse. Restricting to +998 was the biggest win.
  // Still open: the only other limit is 1 code per phone per 60s - up to 60 SMS/hour to
  // ONE number, and unlimited numbers per client. Add:
  //  - per-IP rate limit: @nestjs/throttler on this route (first-party, see AGENTS.md);
  //  - a per-phone daily cap (e.g. send_count + window_started_at columns on this row,
  //    because one row per phone keeps no history to count).
  async requestCode(phone: string) {
    const code = this.generateOtp();

    const hashedCode = this.hashCode(code, phone);
    const [row] = await this.db
      .insert(otpCodesTable)
      .values({
        phone,
        hashedCode,
        expiresAt: sql`now() + interval '5 minutes'`,
      })
      .onConflictDoUpdate({
        target: otpCodesTable.phone,
        set: {
          hashedCode,
          expiresAt: sql`now() + interval '5 minutes'`,
          attempts: 0,
          used: false,
          createdAt: sql`now()`,
        },
        setWhere: sql`${otpCodesTable.createdAt} < now() - interval '60 seconds'`,
      })
      .returning({ id: otpCodesTable.id });

    if (!row) {
      throw new HttpException(
        'Too many requests. Please wait before requesting a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    try {
      await this.sender.send(phone, code);
    } catch (e) {
      await this.db.delete(otpCodesTable).where(eq(otpCodesTable.id, row.id));

      this.logger.error(`Failed to send OTP code to ${phone}: ${e}`);
      throw new ServiceUnavailableException('Failed to send OTP code');
    }
  }
}
