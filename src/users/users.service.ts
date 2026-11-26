import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { usersTable } from '../db/schema/users.js';
import { CreateUserDto } from './dto/create-user.dto.js';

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
      throw new ConflictException(
        'A user with this email or phone number already exists',
      );
    }
  }

  findAll() {
    return `This action returns all users`;
  }

  findOne(id: number) {
    return `This action returns a #${id} user`;
  }

  // update(id: number, updateUserDto: UpdateUserDto) {
  //   return `This action updates a #${id} user`;
  // }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
