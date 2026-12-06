import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient } from '@nestjs/http-client';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';
import { UsersService } from '../users/users.service.js';
import { CustomJwtPayload } from './types/custom-jwt-payload.js';
import { TelegramTokens } from './types/telegram-tokens.js';

@Injectable()
export class AuthService {
  private jwks = createRemoteJWKSet(
    new URL('https://oauth.telegram.org/.well-known/jwks.json'),
  );

  private jwtKey = new TextEncoder().encode(process.env.JWT_SECRET);

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private usersService: UsersService,
  ) {}
  async extractUserFromIdToken({ idToken }: { idToken: string }) {
    const { payload } = await jwtVerify<CustomJwtPayload>(idToken, this.jwks, {
      issuer: 'https://oauth.telegram.org',
      audience: this.configService.getOrThrow('TELEGRAM_CLIENT_ID'),
    });

    return payload;
  }

  async signToken(payload: Record<string, unknown>) {
    return await new SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(this.jwtKey);
  }

  async verifyToken(token: string) {
    const { payload } = await jwtVerify(token, this.jwtKey, {
      algorithms: ['HS256'],
    });
    return payload;
  }

  async loginWithTelegram({
    code,
    codeVerifier,
  }: {
    code: string;
    codeVerifier: string;
  }) {
    const { data } = await this.exchangeTelegramCode({
      code,
      codeVerifier,
    });

    const { sub, name, phone_number, picture } =
      await this.extractUserFromIdToken({
        idToken: data.id_token!,
      });

    if (!sub) throw new UnauthorizedException('no sub');

    await this.usersService.upsertFromTelegram({
      name,
      phone: phone_number,
      picture: picture,
      telegramId: sub,
    });
  }

  async exchangeTelegramCode({
    code,
    codeVerifier,
  }: {
    code: string;
    codeVerifier: string;
  }) {
    try {
      return await this.http.post<TelegramTokens>('/token', {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          client_id: this.configService.getOrThrow('TELEGRAM_CLIENT_ID'),
          client_secret: this.configService.getOrThrow(
            'TELEGRAM_CLIENT_SECRET',
          ),
          redirect_uri: this.configService.getOrThrow('REDIRECT_URI'),
          code_verifier: codeVerifier,
        }),
      });
    } catch {
      throw new UnauthorizedException('Token exchange failed');
    }
  }
}
