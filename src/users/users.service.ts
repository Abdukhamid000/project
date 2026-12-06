import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DatabaseError } from 'pg';
import { usersTable } from '../db/schema/users.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase,
  ) {}

  async create(createUserDto: CreateUserDto) {
    try {
      return await this.db.insert(usersTable).values(createUserDto).returning();
    } catch (e) {
      if (e instanceof DatabaseError && e.code === '23505') {
        throw new ConflictException(
          'A user with this phone number already exists',
        );
      }
      throw e;
    }
  }

  findAll() {
    return this.db.select().from(usersTable);
  }

  async findOne(id: number) {
    const [user] = await this.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id));

    return user;
  }

  async upsertFromTelegram({
    name,
    phone,
    picture,
    telegramId,
  }: {
    name: string;
    phone: string;
    picture: string;
    telegramId: string;
  }) {
    console.log('WORKING');
    return await this.db
      .insert(usersTable)
      .values({
        phone,
        name,
        telegramAvatarUrl: picture,
        telegramId: telegramId,
      })
      .onConflictDoUpdate({
        target: usersTable.telegramId,
        set: { phone, name, telegramAvatarUrl: picture },
      })
      .returning();
  }

  async findOneByTelegramId(id: string) {
    const [user] = await this.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.telegramId, id));

    return user;
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return this.db
      .update(usersTable)
      .set(updateUserDto)
      .where(eq(usersTable.id, id));
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
