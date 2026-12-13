import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument, Model } from 'mongoose';
import type { AccountIdentity } from '../auth/auth.types.js';
import { Booking } from './booking.schema.js';
import type { BookingInput } from './booking.validation.js';
import { Room } from './room.schema.js';

export interface BookedRoomOption {
  id: string;
  name: string;
  bookingCount: number;
}

export interface BookingView {
  id: string;
  roomId: string;
  roomName: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  status: 'booked' | 'cancelled';
}

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Room.name) private readonly roomModel: Model<Room>,
    @InjectModel(Booking.name) private readonly bookingModel: Model<Booking>,
  ) {}

  async listBookedRooms(date: string): Promise<BookedRoomOption[]> {
    const bookings = await this.bookingModel
      .find({ date, status: 'booked' })
      .select('roomId')
      .exec();
    const counts = new Map<string, number>();
    for (const booking of bookings) {
      const roomId = booking.roomId.toString();
      counts.set(roomId, (counts.get(roomId) ?? 0) + 1);
    }

    if (counts.size === 0) return [];
    const rooms = await this.roomModel
      .find({
        _id: { $in: [...counts.keys()] },
        isActive: true,
      })
      .sort({ name: 1 })
      .exec();
    return rooms.map((room) => ({
      id: room._id.toString(),
      name: room.name,
      bookingCount: counts.get(room._id.toString()) ?? 0,
    }));
  }

  async listAvailableRooms(): Promise<Array<{ id: string; name: string }>> {
    const rooms = await this.roomModel
      .find({ isActive: true })
      .sort({ name: 1 })
      .exec();
    return rooms.map((room) => ({
      id: room._id.toString(),
      name: room.name,
    }));
  }

  async getSchedule(
    roomId: string,
    date: string,
  ): Promise<BookingView[]> {
    const room = await this.roomModel
      .findOne({ _id: roomId, isActive: true })
      .exec();
    if (!room) throw new NotFoundException('Room not found');

    const bookings = await this.bookingModel
      .find({ roomId, date })
      .sort({ startTime: 1 })
      .exec();
    return bookings.map((booking) => this.toBookingView(booking, room.name));
  }

  async createBooking(
    input: Required<BookingInput>,
    actor: AccountIdentity,
  ): Promise<BookingView> {
    const room = await this.requireActiveRoom(input.roomId);
    await this.assertNoOverlap(
      input.roomId,
      input.date,
      input.startTime,
      input.endTime,
    );

    const booking = await this.bookingModel.create({
      ...input,
      status: 'booked' as const,
      createdById: new Types.ObjectId(actor.id),
      createdByRole: actor.role,
    });
    return this.toBookingView(booking, room.name);
  }

  async updateBooking(
    bookingId: string,
    input: BookingInput,
  ): Promise<BookingView> {
    const existing = await this.requireBooking(bookingId);
    if (existing.status === 'cancelled') {
      throw new ConflictException('Cancelled bookings cannot be edited');
    }

    const roomId = input.roomId ?? existing.roomId.toString();
    const date = input.date ?? existing.date;
    const startTime = input.startTime ?? existing.startTime;
    const endTime = input.endTime ?? existing.endTime;
    const title = input.title ?? existing.title;
    if (startTime >= endTime) {
      throw new ConflictException('endTime must be later than startTime');
    }

    const room = await this.requireActiveRoom(roomId);
    await this.assertNoOverlap(roomId, date, startTime, endTime, bookingId);

    const booking = await this.bookingModel
      .findByIdAndUpdate(
        bookingId,
        {
          $set: { roomId, date, startTime, endTime, title },
        },
        { new: true, runValidators: true },
      )
      .exec();
    if (!booking) throw new NotFoundException('Booking not found');
    return this.toBookingView(booking, room.name);
  }

  async cancelBooking(bookingId: string): Promise<BookingView> {
    const existing = await this.requireBooking(bookingId);
    if (existing.status === 'cancelled') {
      const room = await this.roomModel.findById(existing.roomId).exec();
      if (!room) throw new NotFoundException('Room not found');
      return this.toBookingView(existing, room.name);
    }

    const booking = await this.bookingModel
      .findByIdAndUpdate(
        bookingId,
        { $set: { status: 'cancelled' } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!booking) throw new NotFoundException('Booking not found');
    const room = await this.roomModel.findById(booking.roomId).exec();
    if (!room) throw new NotFoundException('Room not found');
    return this.toBookingView(booking, room.name);
  }

  private async requireActiveRoom(
    roomId: string,
  ): Promise<HydratedDocument<Room>> {
    const room = await this.roomModel
      .findOne({ _id: roomId, isActive: true })
      .exec();
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }

  private async requireBooking(
    bookingId: string,
  ): Promise<HydratedDocument<Booking>> {
    if (!Types.ObjectId.isValid(bookingId)) {
      throw new NotFoundException('Booking not found');
    }
    const booking = await this.bookingModel.findById(bookingId).exec();
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  private async assertNoOverlap(
    roomId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeId?: string,
  ): Promise<void> {
    const filter = {
      roomId,
      date,
      status: 'booked' as const,
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
      ...(excludeId
        ? { _id: { $ne: new Types.ObjectId(excludeId) } }
        : {}),
    };
    const conflict = await this.bookingModel.exists(filter);
    if (conflict) {
      throw new ConflictException('This room already has a booking during that time');
    }
  }

  private toBookingView(
    booking: HydratedDocument<Booking>,
    roomName: string,
  ): BookingView {
    return {
      id: booking._id.toString(),
      roomId: booking.roomId.toString(),
      roomName,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      title: booking.title,
      status: booking.status,
    };
  }
}
