import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient } from '@nestjs/http-client';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { CustomJwtPayload } from './types/custom-jwt-payload.js';
import { TelegramTokens } from './types/telegram-tokens.js';

@Injectable()
export class AuthService {
  private jwks = createRemoteJWKSet(
    new URL('https://oauth.telegram.org/.well-known/jwks.json'),
  );
  constructor(
    private http: HttpClient,
    private configService: ConfigService,
  ) {}

  async extractUserFromIdToken({ idToken }: { idToken: string }) {
    const { payload } = await jwtVerify<CustomJwtPayload>(idToken, this.jwks, {
      issuer: 'https://oauth.telegram.org',
      audience: this.configService.getOrThrow('TELEGRAM_CLIENT_ID'),
    });

    return payload;
  }

  async loginWithTelegram() {}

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
