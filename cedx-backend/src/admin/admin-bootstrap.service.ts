import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { PasswordHasher } from '../auth/password-hasher.service.js';
import { Admin } from './admin.schema.js';

@Injectable()
export class AdminBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    private readonly passwordHasher: PasswordHasher,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    const secret = this.config.get<string>('ADMIN_SESSION_SECRET');
    if (!secret || Buffer.byteLength(secret) < 32) {
      throw new Error('ADMIN_SESSION_SECRET must contain at least 32 bytes');
    }

    const name = this.config.get<string>('INITIAL_ADMIN_NAME');
    const email = this.config.get<string>('INITIAL_ADMIN_EMAIL')?.trim().toLowerCase();
    const username = this.config.get<string>('INITIAL_ADMIN_USERNAME')?.trim();
    const password = this.config.get<string>('INITIAL_ADMIN_PASSWORD');
    const credentials = [name, email, username, password];

    if (credentials.every((value) => !value)) {
      throw new Error('Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_USERNAME, and INITIAL_ADMIN_PASSWORD');
    }
    if (credentials.some((value) => !value)) {
      throw new Error('All INITIAL_ADMIN_* values must be configured together');
    }
    if (
      !name ||
      name.trim().length > 120 ||
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !username ||
      username.length > 64 ||
      !password ||
      password.length < 12 ||
      password.length > 128
    ) {
      throw new Error('Initial Super Admin credentials do not meet the required format');
    }

    const existing = await this.adminModel
      .findOne({ $or: [{ email }, { username }] })
      .exec();
    if (existing) {
      if (existing.isSuperAdmin && existing.isActive) {
        this.logger.log('Initial Super Admin already exists');
        return;
      }
      throw new Error('Initial admin email or username is already used by a regular admin');
    }

    await this.adminModel.create({
      name: name.trim(),
      email,
      username,
      passwordHash: await this.passwordHasher.hash(password),
      isActive: true,
      isSuperAdmin: true,
    });
    this.logger.log('Created the initial Super Admin account');
  }
}
