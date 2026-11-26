import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Request, Response } from 'express';
import { generatePkceAndState } from '../utils/generate-pkce-state.js';
import { AuthService } from './auth.service.js';
import {
  TelegramCallbackSchema,
  type TelegramCallbackDto,
} from './dto/telegram-callback.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private configService: ConfigService,
  ) {}

  @Get('/telegram')
  loginWithTelegram(@Res() res: Response) {
    const { state, codeChallenge, codeVerifier } = generatePkceAndState();

    const cookieOptions = {
      httpOnly: true,
      secure: true,
      maxAge: 10 * 60 * 1000,
      sameSite: 'lax' as const,
    };
    res.cookie('tg_oauth_state', state, cookieOptions);
    res.cookie('tg_code_verifier', codeVerifier, cookieOptions);

    const redirect = new URL('https://oauth.telegram.org/auth');

    redirect.searchParams.set(
      'client_id',
      this.configService.getOrThrow('TELEGRAM_CLIENT_ID'),
    );
    redirect.searchParams.set(
      'redirect_uri',
      this.configService.getOrThrow('REDIRECT_URI'),
    );
    redirect.searchParams.set('response_type', 'code');
    redirect.searchParams.set('scope', 'openid profile phone');
    redirect.searchParams.set('state', state);
    redirect.searchParams.set('code_challenge', codeChallenge);
    redirect.searchParams.set('code_challenge_method', 'S256');

    res.redirect(302, redirect.toString());
  }

  @Get('/telegram/callback')
  async handleTelegramCallback(
    @Req() req: Request,
    @Res() res: Response,
    @Query({ schema: TelegramCallbackSchema }) { code }: TelegramCallbackDto,
  ) {
    const savedState = req.cookies?.['tg_oauth_state'];
    const codeVerifier = req.cookies?.['tg_code_verifier'];

    // Clear temporary OAuth cookies right away
    res.clearCookie('tg_oauth_state');
    res.clearCookie('tg_code_verifier');

    const { data } = await this.authService.exchangeTelegramCode({
      code,
      codeVerifier,
    });

    const session = await this.authService.extractUserFromIdToken({
      idToken: data.id_token!,
    });

    res.end();
  }
}
