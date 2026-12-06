import { boolean } from 'drizzle-orm/cockroach-core';
import { integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const otpCodesTable = pgTable('otp_codes', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  hashedCode: varchar('hashed_code', { length: 255 }).notNull(),
  phone: varchar({ length: 15 }).unique().notNull(),
  used: boolean().default(false).notNull(),
  attempts: integer().default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  expiresAt: timestamp('expires_at', {
    withTimezone: true,
    mode: 'date',
  }).notNull(),
});
