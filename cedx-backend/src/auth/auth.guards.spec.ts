import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { BookingManagerGuard } from './auth.guards.js';

describe('BookingManagerGuard', () => {
  const guard = new BookingManagerGuard();

  function contextFor(role: string): ExecutionContext {
    const request = { user: { role } };
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;
  }

  it.each(['staff', 'admin', 'superadmin'])('allows %s to manage bookings', (role) => {
    expect(guard.canActivate(contextFor(role))).toBe(true);
  });

  it('denies students from managing bookings', () => {
    expect(() => guard.canActivate(contextFor('student'))).toThrow(ForbiddenException);
  });
});
