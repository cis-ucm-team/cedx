import { BadRequestException } from '@nestjs/common';
import {
  parseCreateUserInput,
  parseUpdateUserInput,
} from './admin.validation.js';

describe('admin user input validation', () => {
  it('normalizes email and requires studentID for students', () => {
    expect(
      parseCreateUserInput({
        role: 'student',
        name: 'Student Example',
        email: 'STUDENT@EXAMPLE.COM',
        username: 'student',
        password: 'a sufficiently long password',
        studentID: 'S-100',
      }),
    ).toMatchObject({
      role: 'student',
      email: 'student@example.com',
      studentID: 'S-100',
    });

    expect(() =>
      parseCreateUserInput({
        role: 'student',
        name: 'Student Example',
        email: 'student@example.com',
        username: 'student',
        password: 'a sufficiently long password',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects privilege escalation and role-inappropriate fields', () => {
    expect(() =>
      parseUpdateUserInput({ isSuperAdmin: true }, 'admin'),
    ).toThrow(BadRequestException);
    expect(() =>
      parseUpdateUserInput({ studentID: 'S-100' }, 'staff'),
    ).toThrow(BadRequestException);
  });
});
