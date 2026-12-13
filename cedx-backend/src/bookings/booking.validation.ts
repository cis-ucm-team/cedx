import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

export interface BookingInput {
  roomId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  title?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rejectUnknownKeys(
  value: Record<string, unknown>,
  allowed: readonly string[],
): void {
  const unexpected = Object.keys(value).find((key) => !allowed.includes(key));
  if (unexpected) throw new BadRequestException(`Unexpected field: ${unexpected}`);
}

function requiredText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${field} must be a string`);
  }
  const text = value.trim();
  if (!text || text.length > maxLength) {
    throw new BadRequestException(`${field} is required and must be at most ${maxLength} characters`);
  }
  return text;
}

function validDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException('date must use YYYY-MM-DD format');
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new BadRequestException('date is invalid');
  }
  return value;
}

function validTime(value: string, field: string): string {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new BadRequestException(`${field} must use 24-hour HH:mm format`);
  }
  return value;
}

function validObjectId(value: unknown, field: string): string {
  const id = requiredText(value, field, 24);
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`${field} is invalid`);
  }
  return id;
}

function validateTimeRange(input: BookingInput): void {
  if (
    input.startTime &&
    input.endTime &&
    input.startTime >= input.endTime
  ) {
    throw new BadRequestException('endTime must be later than startTime');
  }
}

export function parseCreateBookingInput(value: unknown): Required<BookingInput> {
  if (!isRecord(value)) {
    throw new BadRequestException('Request body must be an object');
  }
  rejectUnknownKeys(value, [
    'roomId',
    'date',
    'startTime',
    'endTime',
    'title',
  ]);
  const input: Required<BookingInput> = {
    roomId: validObjectId(value.roomId, 'roomId'),
    date: validDate(requiredText(value.date, 'date', 10)),
    startTime: validTime(requiredText(value.startTime, 'startTime', 5), 'startTime'),
    endTime: validTime(requiredText(value.endTime, 'endTime', 5), 'endTime'),
    title: requiredText(value.title, 'title', 160),
  };
  validateTimeRange(input);
  return input;
}

export function parseUpdateBookingInput(value: unknown): BookingInput {
  if (!isRecord(value)) {
    throw new BadRequestException('Request body must be an object');
  }
  rejectUnknownKeys(value, [
    'roomId',
    'date',
    'startTime',
    'endTime',
    'title',
  ]);
  if (Object.keys(value).length === 0) {
    throw new BadRequestException('At least one field must be provided');
  }

  const input: BookingInput = {};
  if (value.roomId !== undefined) {
    input.roomId = validObjectId(value.roomId, 'roomId');
  }
  if (value.date !== undefined) {
    input.date = validDate(requiredText(value.date, 'date', 10));
  }
  if (value.startTime !== undefined) {
    input.startTime = validTime(
      requiredText(value.startTime, 'startTime', 5),
      'startTime',
    );
  }
  if (value.endTime !== undefined) {
    input.endTime = validTime(
      requiredText(value.endTime, 'endTime', 5),
      'endTime',
    );
  }
  if (value.title !== undefined) {
    input.title = requiredText(value.title, 'title', 160);
  }
  validateTimeRange(input);
  return input;
}

export function parseBookingDate(value: string | undefined): string {
  return validDate(requiredText(value, 'date', 10));
}

export function parseBookingObjectId(value: string | undefined, field: string): string {
  return validObjectId(value, field);
}
