import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import type { AccountRole } from '../auth/auth.types.js';
import { Room } from './room.schema.js';

export type BookingStatus = 'booked' | 'cancelled';

@Schema({ collection: 'bookings', timestamps: true })
export class Booking {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Room.name,
    required: true,
  })
  roomId!: Types.ObjectId;

  @Prop({ required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date!: string;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  startTime!: string;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  endTime!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({
    type: String,
    required: true,
    enum: ['booked', 'cancelled'],
    default: 'booked',
  })
  status!: BookingStatus;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  createdById!: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    enum: ['student', 'staff', 'admin', 'superadmin'],
  })
  createdByRole!: AccountRole;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
BookingSchema.index({ date: 1, roomId: 1, status: 1 });
