import { Module } from '@nestjs/common';
import { HttpClientModule } from '@nestjs/http-client';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    HttpClientModule.register({
      baseUrl: 'https://oauth.telegram.org',
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
