import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { AccountAuthService } from './account-auth.service.js';
import { SESSION_COOKIE } from './auth.constants.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { assertTrustedOrigin } from './trusted-origin.js';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AccountAuthService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      assertTrustedOrigin(request, this.config);
    }
    const token = this.getSessionCookie(request);
    if (!token) throw new UnauthorizedException('Sign-in is required');

    const user = await this.authService.getSessionUser(token);
    if (!user) throw new UnauthorizedException('Session is invalid or expired');
    request.user = user;
    return true;
  }

  private getSessionCookie(request: Request): string | undefined {
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return undefined;
    const prefix = `${SESSION_COOKIE}=`;
    const cookie = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix));
    return cookie?.slice(prefix.length);
  }
}

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.user?.role !== 'superadmin') {
      throw new ForbiddenException('Super Admin access is required');
    }
    return true;
  }
}

@Injectable()
export class BookingManagerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!['staff', 'admin', 'superadmin'].includes(request.user?.role ?? '')) {
      throw new ForbiddenException('Only staff and admins can manage bookings');
    }
    return true;
  }
}
