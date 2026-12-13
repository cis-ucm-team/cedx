import { BadRequestException } from '@nestjs/common';

export interface LoginInput {
  identifier: string;
  password: string;
}

export function parseLoginInput(value: unknown): LoginInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadRequestException('Request body must be an object');
  }
  const input = value as Record<string, unknown>;
  const unexpected = Object.keys(input).find(
    (key) => key !== 'identifier' && key !== 'password',
  );
  if (unexpected) {
    throw new BadRequestException(`Unexpected field: ${unexpected}`);
  }
  if (
    typeof input.identifier !== 'string' ||
    !input.identifier.trim() ||
    input.identifier.trim().length > 254
  ) {
    throw new BadRequestException('identifier is required and must be at most 254 characters');
  }
  if (
    typeof input.password !== 'string' ||
    !input.password ||
    input.password.length > 128
  ) {
    throw new BadRequestException('password is required');
  }
  return { identifier: input.identifier.trim(), password: input.password };
}
