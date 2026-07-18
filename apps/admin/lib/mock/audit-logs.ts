import { createSeededRandom, pick, randomInt } from './seed';
import { ROLE_LABELS, ROLES } from '../rbac';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  ip: string;
  result: 'Success' | 'Failed';
}

const ACTORS = ['a.rossi@cdc-platform.io', 's.diallo@cdc-platform.io', 'k.tanaka@cdc-platform.io', 'n.haddad@cdc-platform.io', 'system-bot'];
const ACTIONS = [
  'Updated user status',
  'Froze wallet',
  'Approved KYC',
  'Rejected KYC',
  'Adjusted staking pool',
  'Exported report',
  'Updated role permissions',
  'Published announcement',
  'Reset API key',
  'Changed platform setting',
  'Signed in',
  'Failed sign-in attempt',
];

function generateLogs(count: number): AuditLogEntry[] {
  const random = createSeededRandom(8008);
  return Array.from({ length: count }, (_, i) => {
    const minutesAgo = randomInt(random, 1, 60 * 24 * 21);
    const failed = random() < 0.08;
    return {
      id: `log-${8000 + i}`,
      timestamp: minutesAgo < 60 ? `${minutesAgo}m ago` : `${Math.round(minutesAgo / 60)}h ago`,
      actor: pick(random, ACTORS),
      actorRole: ROLE_LABELS[pick(random, ROLES)],
      action: pick(random, ACTIONS),
      target: `usr-${1000 + randomInt(random, 0, 55)}`,
      ip: `${randomInt(random, 10, 250)}.${randomInt(random, 0, 255)}.${randomInt(random, 0, 255)}.${randomInt(random, 1, 254)}`,
      result: failed ? 'Failed' : 'Success',
    };
  });
}

export const auditLogs = generateLogs(70);
