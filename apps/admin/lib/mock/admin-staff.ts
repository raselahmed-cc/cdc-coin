import type { Role } from '../rbac';

export interface AdminStaffMember {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const adminStaff: AdminStaffMember[] = [
  { id: 'stf-1', name: 'Ava Chen', email: 'a.chen@cdc-platform.io', role: 'super_admin' },
  { id: 'stf-2', name: 'Marcus Fischer', email: 'm.fischer@cdc-platform.io', role: 'admin' },
  { id: 'stf-3', name: 'Priya Suzuki', email: 'p.suzuki@cdc-platform.io', role: 'admin' },
  { id: 'stf-4', name: 'Nadia Haddad', email: 'n.haddad@cdc-platform.io', role: 'auditor' },
  { id: 'stf-5', name: 'Kenji Tanaka', email: 'k.tanaka@cdc-platform.io', role: 'support' },
  { id: 'stf-6', name: 'Sofia Rossi', email: 's.rossi@cdc-platform.io', role: 'support' },
  { id: 'stf-7', name: 'Omar Diallo', email: 'o.diallo@cdc-platform.io', role: 'support' },
  { id: 'stf-8', name: 'Elena Petrov', email: 'e.petrov@cdc-platform.io', role: 'viewer' },
];

export function staffCountByRole(role: Role): number {
  return adminStaff.filter((member) => member.role === role).length;
}
