export type UserRole = 'USER' | 'trader' | 'admin' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export interface UserSummary {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  status?: UserStatus;
  is_active?: number | boolean;
  subscription_status?: string | null;
  plan_name?: string | null;
  created_at?: string;
  createdAt?: string;
  suspendedAt?: string | null;
  suspensionReason?: string | null;
  deletedAt?: string | null;
}

export interface SuspendUserPayload {
  reason: string;
}

export interface DeleteUserPayload {
  reason: string;
  confirmation: string;
}
