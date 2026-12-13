import { BadRequestException } from '@nestjs/common';
import {
  parseCreateBookingInput,
  parseUpdateBookingInput,
} from './booking.validation.js';

describe('booking input validation', () => {
  const booking = {
    roomId: '507f1f77bcf86cd799439012',
    date: '2026-12-03',
    startTime: '08:00',
    endTime: '09:30',
    title: 'Project review',
  };

  it('accepts a valid booking and trims its title', () => {
    expect(parseCreateBookingInput({ ...booking, title: ' Project review ' })).toMatchObject({
      ...booking,
      title: 'Project review',
    });
  });

  it('rejects invalid calendar dates and overlapping time ranges', () => {
    expect(() =>
      parseCreateBookingInput({ ...booking, date: '2026-02-30' }),
    ).toThrow(BadRequestException);
    expect(() =>
      parseCreateBookingInput({ ...booking, startTime: '10:00', endTime: '09:30' }),
    ).toThrow(BadRequestException);
  });

  it('requires an update to contain a valid field', () => {
    expect(() => parseUpdateBookingInput({})).toThrow(BadRequestException);
    expect(() =>
      parseUpdateBookingInput({ status: 'cancelled' }),
    ).toThrow(BadRequestException);
  });

  it('rejects the removed projectId field', () => {
    expect(() =>
      parseCreateBookingInput({
        ...booking,
        projectId: '507f1f77bcf86cd799439011',
      }),
    ).toThrow(BadRequestException);
  });
});
