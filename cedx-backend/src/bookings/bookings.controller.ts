import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  BookingManagerGuard,
  SessionAuthGuard,
} from '../auth/auth.guards.js';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import {
  parseBookingDate,
  parseBookingObjectId,
  parseCreateBookingInput,
  parseUpdateBookingInput,
} from './booking.validation.js';
import { BookingsService } from './bookings.service.js';

@Controller('api/bookings')
@UseGuards(SessionAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('rooms')
  @UseGuards(BookingManagerGuard)
  listRooms(@Query('date') date?: string) {
    return this.bookingsService.listBookedRooms(
      parseBookingDate(date),
    );
  }

  @Get('rooms/available')
  @UseGuards(BookingManagerGuard)
  listAvailableRooms() {
    return this.bookingsService.listAvailableRooms();
  }

  @Get('schedule')
  @UseGuards(BookingManagerGuard)
  getSchedule(
    @Query('roomId') roomId?: string,
    @Query('date') date?: string,
  ) {
    return this.bookingsService.getSchedule(
      parseBookingObjectId(roomId, 'roomId'),
      parseBookingDate(date),
    );
  }

  @Post()
  @UseGuards(BookingManagerGuard)
  createBooking(
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.bookingsService.createBooking(
      parseCreateBookingInput(body),
      request.user,
    );
  }

  @Patch(':id')
  @UseGuards(BookingManagerGuard)
  updateBooking(@Param('id') id: string, @Body() body: unknown) {
    return this.bookingsService.updateBooking(
      id,
      parseUpdateBookingInput(body),
    );
  }

  @Patch(':id/cancel')
  @UseGuards(BookingManagerGuard)
  cancelBooking(@Param('id') id: string) {
    return this.bookingsService.cancelBooking(id);
  }
}
