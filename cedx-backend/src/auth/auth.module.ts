import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Admin, AdminSchema } from '../admin/admin.schema.js';
import { Staff, StaffSchema } from '../staff/staff.schema.js';
import { Student, StudentSchema } from '../student/student.schema.js';
import { AccountAuthService } from './account-auth.service.js';
import { AuthController } from './auth.controller.js';
import {
  BookingManagerGuard,
  SessionAuthGuard,
  SuperAdminGuard,
} from './auth.guards.js';
import { PasswordHasher } from './password-hasher.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Admin.name, schema: AdminSchema },
      { name: Staff.name, schema: StaffSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AccountAuthService,
    BookingManagerGuard,
    PasswordHasher,
    SessionAuthGuard,
    SuperAdminGuard,
  ],
  exports: [
    AccountAuthService,
    BookingManagerGuard,
    PasswordHasher,
    SessionAuthGuard,
    SuperAdminGuard,
  ],
})
export class AuthModule {}
