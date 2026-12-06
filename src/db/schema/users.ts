import {
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const usersTable = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }),
  phone: varchar({ length: 15 }).unique().notNull(),
  role: text({ enum: ['admin', 'user'] })
    .default('user')
    .notNull(),

  telegramId: varchar('telegram_id', { length: 255 }).unique(),
  telegramUsername: varchar('telegram_username', { length: 255 }),
  telegramAvatarUrl: text('telegram_avatar_url'),

  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date()),
});
