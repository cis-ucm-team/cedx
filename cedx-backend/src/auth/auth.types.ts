import type { Request } from 'express';

export type AccountRole = 'student' | 'staff' | 'admin' | 'superadmin';

export interface AccountIdentity {
  id: string;
  name: string;
  email: string;
  username: string;
  role: AccountRole;
}

export interface AuthenticatedRequest extends Request {
  user: AccountIdentity;
}
