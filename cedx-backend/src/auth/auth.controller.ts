import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AccountAuthService } from './account-auth.service.js';
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from './auth.constants.js';
import { SessionAuthGuard } from './auth.guards.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { assertTrustedOrigin } from './trusted-origin.js';
import { parseLoginInput } from './login.validation.js';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AccountAuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  async login(
    @Body() body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    assertTrustedOrigin(request, this.config);
    const input = parseLoginInput(body);
    const user = await this.authService.login(input.identifier, input.password);
    const token = this.authService.createSessionToken(user);
    response.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: this.isSecureCookie(),
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS * 1000,
    });
    return { user };
  }

  @Post('logout')
  @UseGuards(SessionAuthGuard)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: this.isSecureCookie(),
      sameSite: 'strict',
      path: '/',
    });
    return { success: true };
  }

  @Get('session')
  @UseGuards(SessionAuthGuard)
  session(@Req() request: AuthenticatedRequest) {
    return { user: request.user };
  }

  private isSecureCookie(): boolean {
    return (
      this.config.get<string>('NODE_ENV') === 'production' ||
      this.config.get<string>('ADMIN_COOKIE_SECURE') === 'true'
    );
  }
}
