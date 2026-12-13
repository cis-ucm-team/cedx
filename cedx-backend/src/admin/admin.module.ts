import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { Admin, AdminSchema } from './admin.schema.js';
import { Staff, StaffSchema } from '../staff/staff.schema.js';
import { Student, StudentSchema } from '../student/student.schema.js';
import { AdminBootstrapService } from './admin-bootstrap.service.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: Admin.name, schema: AdminSchema },
      { name: Staff.name, schema: StaffSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminBootstrapService, AdminService],
})
export class AdminModule {}
