export type ManagedRole = 'student' | 'staff' | 'admin';
export type RoleFilter = ManagedRole | 'all';

export interface AdminIdentity {
  id: string;
  name: string;
  email: string;
  username: string;
}

export interface ManagedUser {
  id: string;
  role: ManagedRole;
  name: string;
  email: string;
  username: string;
  isActive: boolean;
  studentID?: string;
  isSuperAdmin?: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}
