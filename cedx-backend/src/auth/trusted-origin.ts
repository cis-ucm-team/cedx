import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

export function assertTrustedOrigin(
  request: Request,
  config: ConfigService,
): void {
  const allowedOrigin =
    config.get<string>('ADMIN_PANEL_ORIGIN') ?? 'http://localhost:5173';
  if (request.headers.origin !== allowedOrigin) {
    throw new ForbiddenException('Request origin is not allowed');
  }
}
