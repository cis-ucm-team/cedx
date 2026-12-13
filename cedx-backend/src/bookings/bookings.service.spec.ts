import { ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { vi } from 'vitest';
import { BookingsService } from './bookings.service.js';

function query(value: unknown) {
  const result = {
    select: vi.fn(),
    sort: vi.fn(),
    exec: vi.fn().mockResolvedValue(value),
  };
  result.select.mockReturnValue(result);
  result.sort.mockReturnValue(result);
  return result;
}

describe('BookingsService', () => {
  const roomId = new Types.ObjectId();
  const bookingId = new Types.ObjectId();
  const actor = {
    id: new Types.ObjectId().toString(),
    name: 'Staff User',
    email: 'staff@example.com',
    username: 'staff',
    role: 'staff' as const,
  };

  it('lists active booked rooms for a date without a project filter', async () => {
    const bookingModel = {
      find: vi.fn(() => query([{ roomId }])),
    };
    const roomModel = {
      find: vi.fn(() => query([{ _id: roomId, name: 'Classroom 301' }])),
    };
    const service = new BookingsService(
      roomModel as never,
      bookingModel as never,
    );

    await expect(service.listBookedRooms('2026-12-03')).resolves.toEqual([
      { id: roomId.toString(), name: 'Classroom 301', bookingCount: 1 },
    ]);
    expect(bookingModel.find).toHaveBeenCalledWith({
      date: '2026-12-03',
      status: 'booked',
    });
    expect(roomModel.find).toHaveBeenCalledWith({
      _id: { $in: [roomId.toString()] },
      isActive: true,
    });
  });

  it('rejects a booking when the room has an overlapping active booking', async () => {
    const roomModel = {
      findOne: vi.fn(() => query({ _id: roomId, name: 'Classroom 301' })),
    };
    const bookingModel = {
      exists: vi.fn().mockResolvedValue({ _id: bookingId }),
      create: vi.fn(),
    };
    const service = new BookingsService(
      roomModel as never,
      bookingModel as never,
    );

    await expect(
      service.createBooking(
        {
          roomId: roomId.toString(),
          date: '2026-12-03',
          startTime: '09:00',
          endTime: '10:00',
          title: 'Project review',
        },
        actor,
      ),
    ).rejects.toThrow(ConflictException);
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it('cancels a booking by setting its status instead of deleting it', async () => {
    const existing = {
      _id: bookingId,
      roomId,
      date: '2026-12-03',
      startTime: '09:00',
      endTime: '10:00',
      title: 'Project review',
      status: 'booked',
    };
    const cancelled = { ...existing, status: 'cancelled' };
    const roomModel = {
      findById: vi.fn(() => query({ _id: roomId, name: 'Classroom 301' })),
    };
    const bookingModel = {
      findById: vi.fn(() => query(existing)),
      findByIdAndUpdate: vi.fn(() => query(cancelled)),
    };
    const service = new BookingsService(
      roomModel as never,
      bookingModel as never,
    );

    await expect(service.cancelBooking(bookingId.toString())).resolves.toMatchObject({
      id: bookingId.toString(),
      status: 'cancelled',
    });
    expect(bookingModel.findByIdAndUpdate).toHaveBeenCalledWith(
      bookingId.toString(),
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );
  });
});
