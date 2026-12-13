import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { HydratedDocument, Model } from 'mongoose';
import { Admin } from '../admin/admin.schema.js';
import { Staff } from '../staff/staff.schema.js';
import { Student } from '../student/student.schema.js';
import type { AccountIdentity, AccountRole } from './auth.types.js';
import { PasswordHasher } from './password-hasher.service.js';
import { SESSION_MAX_AGE_SECONDS } from './auth.constants.js';

type AccountDocument =
  | HydratedDocument<Student>
  | HydratedDocument<Staff>
  | HydratedDocument<Admin>;

interface SessionClaims {
  sub: string;
  role: AccountRole;
  exp: number;
}

function isAccountRole(value: unknown): value is AccountRole {
  return (
    value === 'student' ||
    value === 'staff' ||
    value === 'admin' ||
    value === 'superadmin'
  );
}

@Injectable()
export class AccountAuthService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Staff.name) private readonly staffModel: Model<Staff>,
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    private readonly passwordHasher: PasswordHasher,
    private readonly config: ConfigService,
  ) {}

  async login(identifier: string, password: string): Promise<AccountIdentity> {
    const normalizedIdentifier = identifier.trim();
    const lookup = {
      $or: [
        { email: normalizedIdentifier.toLowerCase() },
        { username: normalizedIdentifier },
      ],
    };
    const [student, staff, admin] = await Promise.all([
      this.studentModel.findOne(lookup).select('+passwordHash').exec(),
      this.staffModel.findOne(lookup).select('+passwordHash').exec(),
      this.adminModel.findOne(lookup).select('+passwordHash').exec(),
    ]);

    const matches = [
      student ? { document: student, role: 'student' as const } : undefined,
      staff ? { document: staff, role: 'staff' as const } : undefined,
      admin
        ? {
            document: admin,
            role: admin.isSuperAdmin ? ('superadmin' as const) : ('admin' as const),
          }
        : undefined,
    ].filter((match) => match !== undefined);
    if (
      matches.length !== 1 ||
      !matches[0].document.isActive ||
      !(await this.passwordHasher.verify(password, matches[0].document.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.toIdentity(matches[0].document, matches[0].role);
  }

  createSessionToken(account: Pick<AccountIdentity, 'id' | 'role'>): string {
    const claims: SessionClaims = {
      sub: account.id,
      role: account.role,
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
    };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const signature = createHmac('sha256', this.sessionSecret())
      .update(payload)
      .digest('base64url');
    return `${payload}.${signature}`;
  }

  async getSessionUser(token: string): Promise<AccountIdentity | null> {
    const claims = this.verifySessionToken(token);
    if (!claims) return null;

    if (claims.role === 'student') {
      const student = await this.studentModel
        .findOne({ _id: claims.sub, isActive: true })
        .exec();
      return student ? this.toIdentity(student, 'student') : null;
    }
    if (claims.role === 'staff') {
      const staff = await this.staffModel
        .findOne({ _id: claims.sub, isActive: true })
        .exec();
      return staff ? this.toIdentity(staff, 'staff') : null;
    }

    const isSuperAdmin = claims.role === 'superadmin';
    const admin = await this.adminModel
      .findOne({
        _id: claims.sub,
        isActive: true,
        isSuperAdmin,
      })
      .exec();
    return admin ? this.toIdentity(admin, claims.role) : null;
  }

  private verifySessionToken(token: string): SessionClaims | null {
    const [payload, signature, ...extra] = token.split('.');
    if (!payload || !signature || extra.length > 0) return null;

    const expectedSignature = createHmac('sha256', this.sessionSecret())
      .update(payload)
      .digest();
    const providedSignature = Buffer.from(signature, 'base64url');
    if (
      providedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(providedSignature, expectedSignature)
    ) {
      return null;
    }

    let claims: unknown;
    try {
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
    if (
      typeof claims !== 'object' ||
      claims === null ||
      !('sub' in claims) ||
      typeof claims.sub !== 'string' ||
      !('role' in claims) ||
      !isAccountRole(claims.role) ||
      !('exp' in claims) ||
      typeof claims.exp !== 'number' ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { sub: claims.sub, role: claims.role, exp: claims.exp };
  }

  private sessionSecret(): string {
    const secret = this.config.get<string>('ADMIN_SESSION_SECRET');
    if (!secret || Buffer.byteLength(secret) < 32) {
      throw new Error('ADMIN_SESSION_SECRET must contain at least 32 bytes');
    }
    return secret;
  }

  private toIdentity(
    account: AccountDocument,
    role: AccountRole,
  ): AccountIdentity {
    return {
      id: account._id.toString(),
      name: account.name,
      email: account.email,
      username: account.username,
      role,
    };
  }
}
