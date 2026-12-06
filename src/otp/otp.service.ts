import {
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq, sql } from 'drizzle-orm';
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
  constructor(
    @Inject(OTP_SENDER) private sender: OtpSender,
    private cfg: ConfigService,
    private authService: AuthService,
    @InjectDrizzle()
    private db: NodePgDatabase,
  ) {}

  hashCode(code: string) {
    return crypto
      .createHash('sha256', this.cfg.getOrThrow('OTP_SECRET'))
      .update(code)
      .digest('hex');
  }

  generateOtp() {
    return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  async findOtpByPhone(phone: string) {
    return this.db
      .select()
      .from(otpCodesTable)
      .where(eq(otpCodesTable.phone, phone))
      .orderBy(desc(otpCodesTable.createdAt))
      .limit(1);
  }

  async verifyOtp(phone: string, code: string) {
    const [existingOtp] = await this.findOtpByPhone(phone);
    if (
      !existingOtp ||
      existingOtp.used ||
      existingOtp.expiresAt.getTime() < Date.now()
    ) {
      throw new HttpException('Invalid or expired OTP code', 400);
    }

    const hashedCode = this.hashCode(code);
    if (existingOtp.hashedCode !== hashedCode) {
      await this.db
        .update(otpCodesTable)
        .set({ attempts: sql`${otpCodesTable.attempts} + 1` })
        .where(eq(otpCodesTable.phone, phone));
      throw new HttpException('Invalid OTP code', 400);
    }

    if (existingOtp.attempts >= 5) {
      throw new HttpException(
        'Too many attempts. Please request a new code.',
        429,
      );
    }

    await this.db
      .update(otpCodesTable)
      .set({ used: true })
      .where(eq(otpCodesTable.phone, phone));

    return { token: await this.authService.signToken({ phone }) };
  }

  async requestCode(phone: string) {
    const code = this.generateOtp();

    const hashedCode = this.hashCode(code);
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
        429,
      );
    }

    try {
      await this.sender.send(phone, code);
    } catch (e) {
      throw new ServiceUnavailableException('Failed to send OTP code');
    }
  }
}
