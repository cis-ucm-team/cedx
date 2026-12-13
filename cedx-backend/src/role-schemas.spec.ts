import { AdminSchema } from './admin/admin.schema.js';
import { StaffSchema } from './staff/staff.schema.js';
import { StudentSchema } from './student/student.schema.js';

describe('role schemas', () => {
  it('uses separate collections and keeps studentID on students only', () => {
    expect(StudentSchema.options.collection).toBe('students');
    expect(StaffSchema.options.collection).toBe('staff');
    expect(AdminSchema.options.collection).toBe('admins');

    expect(StudentSchema.path('studentID')).toBeDefined();
    expect(StaffSchema.path('studentID')).toBeUndefined();
    expect(AdminSchema.path('studentID')).toBeUndefined();
  });

  it('uses shared credential fields without a role discriminator', () => {
    for (const schema of [StudentSchema, StaffSchema, AdminSchema]) {
      expect(schema.path('name')).toBeDefined();
      expect(schema.path('email')).toBeDefined();
      expect(schema.path('username')).toBeDefined();
      expect(schema.path('passwordHash')).toBeDefined();
      expect(schema.path('role')).toBeUndefined();
      expect(schema.path('passwordHash')?.options.select).toBe(false);
    }
  });
});
