import { BadRequestException } from '@nestjs/common';
import type { ManagedRole, RoleFilter } from './admin.types.js';

export interface CreateUserInput {
  role: ManagedRole;
  name: string;
  email: string;
  username: string;
  password: string;
  studentID?: string;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  username?: string;
  password?: string;
  studentID?: string;
  isActive?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectUnknownKeys(
  value: Record<string, unknown>,
  allowedKeys: readonly string[],
): void {
  const unexpected = Object.keys(value).find((key) => !allowedKeys.includes(key));
  if (unexpected) {
    throw new BadRequestException(`Unexpected field: ${unexpected}`);
  }
}

function requiredText(
  value: unknown,
  field: string,
  maxLength: number,
): string {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} must be a string`);
  }

  const text = value.trim();
  if (!text || text.length > maxLength) {
    throw new BadRequestException(`${field} is required and must be at most ${maxLength} characters`);
  }
  return text;
}

function optionalText(
  value: unknown,
  field: string,
  maxLength: number,
): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return requiredText(value, field, maxLength);
}

function emailText(value: unknown): string {
  const email = requiredText(value, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException('email must be a valid email address');
  }
  return email;
}

function passwordText(value: unknown): string {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128) {
    throw new BadRequestException('password must be between 12 and 128 characters');
  }
  return value;
}

export function parseCreateUserInput(value: unknown): CreateUserInput {
  if (!isRecord(value)) {
    throw new BadRequestException('Request body must be an object');
  }
  rejectUnknownKeys(value, ['role', 'name', 'email', 'username', 'password', 'studentID']);

  const role = value.role;
  if (role !== 'student' && role !== 'staff' && role !== 'admin') {
    throw new BadRequestException('role must be student, staff, or admin');
  }
  const studentID = optionalText(value.studentID, 'studentID', 64);
  if (role === 'student' && !studentID) {
    throw new BadRequestException('studentID is required for students');
  }
  if (role !== 'student' && studentID) {
    throw new BadRequestException('studentID is only valid for students');
  }

  return {
    role,
    name: requiredText(value.name, 'name', 120),
    email: emailText(value.email),
    username: requiredText(value.username, 'username', 64),
    password: passwordText(value.password),
    ...(studentID ? { studentID } : {}),
  };
}

export function parseUpdateUserInput(
  value: unknown,
  role: ManagedRole,
): UpdateUserInput {
  if (!isRecord(value)) {
    throw new BadRequestException('Request body must be an object');
  }
  rejectUnknownKeys(value, ['name', 'email', 'username', 'password', 'studentID', 'isActive']);
  if (Object.keys(value).length === 0) {
    throw new BadRequestException('At least one field must be provided');
  }
  if (role !== 'student' && value.studentID !== undefined) {
    throw new BadRequestException('studentID is only valid for students');
  }
  if (value.isActive !== undefined && typeof value.isActive !== 'boolean') {
    throw new BadRequestException('isActive must be a boolean');
  }

  const update: UpdateUserInput = {};
  const name = optionalText(value.name, 'name', 120);
  const email = value.email === undefined ? undefined : emailText(value.email);
  const username = optionalText(value.username, 'username', 64);
  const password = value.password === undefined ? undefined : passwordText(value.password);
  const studentID = optionalText(value.studentID, 'studentID', 64);

  if (name !== undefined) update.name = name;
  if (email !== undefined) update.email = email;
  if (username !== undefined) update.username = username;
  if (password !== undefined) update.password = password;
  if (studentID !== undefined) update.studentID = studentID;
  if (typeof value.isActive === 'boolean') update.isActive = value.isActive;
  return update;
}

export function parseManagedRole(value: string): ManagedRole {
  if (value === 'student' || value === 'staff' || value === 'admin') {
    return value;
  }
  throw new BadRequestException('role must be student, staff, or admin');
}

export function parseRoleFilter(value?: string): RoleFilter {
  if (!value || value === 'all') {
    return 'all';
  }
  return parseManagedRole(value);
}
