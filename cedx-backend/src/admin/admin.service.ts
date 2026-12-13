import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument, Model } from 'mongoose';
import { Admin } from './admin.schema.js';
import { Staff } from '../staff/staff.schema.js';
import { Student } from '../student/student.schema.js';
import type {
  ManagedRole,
  ManagedUser,
  RoleFilter,
} from './admin.types.js';
import type { CreateUserInput, UpdateUserInput } from './admin.validation.js';
import { PasswordHasher } from '../auth/password-hasher.service.js';

type UserDocument =
  | HydratedDocument<Student>
  | HydratedDocument<Staff>
  | HydratedDocument<Admin>;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function translateDuplicateKeyError(error: unknown): never {
  if (isDuplicateKeyError(error)) {
    throw new ConflictException('Email, username, or studentID is already in use');
  }
  throw error;
}

function commonFields(
  user: UserDocument,
): Omit<ManagedUser, 'role' | 'studentID' | 'isSuperAdmin'> {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    username: user.username,
    isActive: user.isActive,
    createdAt: user.createdAt?.toISOString() ?? null,
    updatedAt: user.updatedAt?.toISOString() ?? null,
  };
}

function toStudentUser(user: HydratedDocument<Student>): ManagedUser {
  return { ...commonFields(user), role: 'student', studentID: user.studentID };
}

function toStaffUser(user: HydratedDocument<Staff>): ManagedUser {
  return { ...commonFields(user), role: 'staff' };
}

function toAdminUser(user: HydratedDocument<Admin>): ManagedUser {
  return { ...commonFields(user), role: 'admin', isSuperAdmin: user.isSuperAdmin };
}

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Staff.name) private readonly staffModel: Model<Staff>,
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async listUsers(role: RoleFilter, search?: string): Promise<ManagedUser[]> {
    const normalizedSearch = search?.trim();
    if (normalizedSearch && normalizedSearch.length > 100) {
      throw new BadRequestException('Search must be at most 100 characters');
    }

    const pattern = normalizedSearch
      ? new RegExp(escapeRegex(normalizedSearch), 'i')
      : undefined;
    const users: ManagedUser[] = [];

    if (role === 'all' || role === 'student') {
      const filter = pattern
        ? {
            $or: [
              { name: pattern },
              { email: pattern },
              { username: pattern },
              { studentID: pattern },
            ],
          }
        : {};
      const students = await this.studentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .exec();
      users.push(...students.map(toStudentUser));
    }

    if (role === 'all' || role === 'staff') {
      const filter = pattern
        ? { $or: [{ name: pattern }, { email: pattern }, { username: pattern }] }
        : {};
      const staff = await this.staffModel
        .find(filter)
        .sort({ createdAt: -1 })
        .exec();
      users.push(...staff.map(toStaffUser));
    }

    if (role === 'all' || role === 'admin') {
      const filter = pattern
        ? { $or: [{ name: pattern }, { email: pattern }, { username: pattern }] }
        : {};
      const admins = await this.adminModel
        .find(filter)
        .sort({ createdAt: -1 })
        .exec();
      users.push(...admins.map(toAdminUser));
    }

    return users.sort((first, second) =>
      (second.createdAt ?? '').localeCompare(first.createdAt ?? ''),
    );
  }

  async createUser(input: CreateUserInput): Promise<ManagedUser> {
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();
    await this.ensureCredentialsAvailable(email, username);
    const passwordHash = await this.passwordHasher.hash(input.password);
    const base = {
      name: input.name.trim(),
      email,
      username,
      passwordHash,
      isActive: true,
    };

    try {
      if (input.role === 'student') {
        const student = await this.studentModel.create({
          ...base,
          studentID: input.studentID,
        });
        return toStudentUser(student);
      }
      if (input.role === 'staff') {
        const staff = await this.staffModel.create(base);
        return toStaffUser(staff);
      }
      const admin = await this.adminModel.create({ ...base, isSuperAdmin: false });
      return toAdminUser(admin);
    } catch (error) {
      translateDuplicateKeyError(error);
    }
  }

  async updateUser(
    role: ManagedRole,
    id: string,
    input: UpdateUserInput,
    actorId: string,
  ): Promise<ManagedUser> {
    this.assertValidId(id);
    if (id === actorId && input.isActive === false) {
      throw new ForbiddenException('You cannot deactivate your own account');
    }

    if (role === 'student') {
      const existing = await this.studentModel.findById(id).exec();
      if (!existing) throw new NotFoundException('User not found');
      await this.ensureCredentialsAvailable(
        input.email ?? existing.email,
        input.username ?? existing.username,
        role,
        id,
      );
      const update: Partial<Student> = {};
      if (input.name !== undefined) update.name = input.name;
      if (input.email !== undefined) update.email = input.email;
      if (input.username !== undefined) update.username = input.username;
      if (input.studentID !== undefined) update.studentID = input.studentID;
      if (input.isActive !== undefined) update.isActive = input.isActive;
      if (input.password !== undefined) {
        update.passwordHash = await this.passwordHasher.hash(input.password);
      }
      return this.updateStudent(id, update);
    }

    if (role === 'staff') {
      const existing = await this.staffModel.findById(id).exec();
      if (!existing) throw new NotFoundException('User not found');
      await this.ensureCredentialsAvailable(
        input.email ?? existing.email,
        input.username ?? existing.username,
        role,
        id,
      );
      const update: Partial<Staff> = {};
      if (input.name !== undefined) update.name = input.name;
      if (input.email !== undefined) update.email = input.email;
      if (input.username !== undefined) update.username = input.username;
      if (input.isActive !== undefined) update.isActive = input.isActive;
      if (input.password !== undefined) {
        update.passwordHash = await this.passwordHasher.hash(input.password);
      }
      return this.updateStaff(id, update);
    }

    const existing = await this.adminModel.findById(id).exec();
    if (!existing) throw new NotFoundException('User not found');
    if (existing.isSuperAdmin && input.isActive === false) {
      const activeSuperAdmins = await this.adminModel
        .countDocuments({ isSuperAdmin: true, isActive: true })
        .exec();
      if (activeSuperAdmins <= 1) {
        throw new ConflictException('At least one active Super Admin must remain');
      }
    }
    await this.ensureCredentialsAvailable(
      input.email ?? existing.email,
      input.username ?? existing.username,
      role,
      id,
    );
    const update: Partial<Admin> = {};
    if (input.name !== undefined) update.name = input.name;
    if (input.email !== undefined) update.email = input.email;
    if (input.username !== undefined) update.username = input.username;
    if (input.isActive !== undefined) update.isActive = input.isActive;
    if (input.password !== undefined) {
      update.passwordHash = await this.passwordHasher.hash(input.password);
    }
    return this.updateAdmin(id, update);
  }

  async deleteUser(role: ManagedRole, id: string, actorId: string): Promise<void> {
    this.assertValidId(id);
    if (id === actorId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    if (role === 'student') {
      const result = await this.studentModel.deleteOne({ _id: id }).exec();
      if (result.deletedCount === 0) throw new NotFoundException('User not found');
      return;
    }
    if (role === 'staff') {
      const result = await this.staffModel.deleteOne({ _id: id }).exec();
      if (result.deletedCount === 0) throw new NotFoundException('User not found');
      return;
    }

    const existing = await this.adminModel.findById(id).exec();
    if (!existing) throw new NotFoundException('User not found');
    if (existing.isSuperAdmin && existing.isActive) {
      const activeSuperAdmins = await this.adminModel
        .countDocuments({ isSuperAdmin: true, isActive: true })
        .exec();
      if (activeSuperAdmins <= 1) {
        throw new ConflictException('At least one active Super Admin must remain');
      }
    }
    await this.adminModel.deleteOne({ _id: id }).exec();
  }

  private async ensureCredentialsAvailable(
    email: string,
    username: string,
    excludeRole?: ManagedRole,
    excludeId?: string,
  ): Promise<void> {
    const credentials = { $or: [{ email }, { username }] };
    const studentFilter = {
      ...credentials,
      ...(excludeRole === 'student' && excludeId
        ? { _id: { $ne: excludeId } }
        : {}),
    };
    const staffFilter = {
      ...credentials,
      ...(excludeRole === 'staff' && excludeId
        ? { _id: { $ne: excludeId } }
        : {}),
    };
    const adminFilter = {
      ...credentials,
      ...(excludeRole === 'admin' && excludeId
        ? { _id: { $ne: excludeId } }
        : {}),
    };
    const [student, staff, admin] = await Promise.all([
      this.studentModel.exists(studentFilter),
      this.staffModel.exists(staffFilter),
      this.adminModel.exists(adminFilter),
    ]);

    if (student || staff || admin) {
      throw new ConflictException('Email and username must be unique across all users');
    }
  }

  private async updateStudent(
    id: string,
    update: Partial<Student>,
  ): Promise<ManagedUser> {
    try {
      const user = await this.studentModel
        .findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })
        .exec();
      if (!user) throw new NotFoundException('User not found');
      return toStudentUser(user);
    } catch (error) {
      translateDuplicateKeyError(error);
    }
  }

  private async updateStaff(
    id: string,
    update: Partial<Staff>,
  ): Promise<ManagedUser> {
    try {
      const user = await this.staffModel
        .findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })
        .exec();
      if (!user) throw new NotFoundException('User not found');
      return toStaffUser(user);
    } catch (error) {
      translateDuplicateKeyError(error);
    }
  }

  private async updateAdmin(
    id: string,
    update: Partial<Admin>,
  ): Promise<ManagedUser> {
    try {
      const user = await this.adminModel
        .findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })
        .exec();
      if (!user) throw new NotFoundException('User not found');
      return toAdminUser(user);
    } catch (error) {
      translateDuplicateKeyError(error);
    }
  }

  private assertValidId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('User not found');
    }
  }
}
