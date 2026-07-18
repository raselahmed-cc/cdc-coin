import { createSeededRandom, pick, randomFloat, randomInt } from './seed';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  tier: 'Standard' | 'VIP' | 'Institutional';
  kycStatus: 'Verified' | 'Pending' | 'Rejected';
  status: 'Active' | 'Suspended' | 'Banned';
  balance: number;
  country: string;
  joined: string;
}

const FIRST_NAMES = ['Ava', 'Liam', 'Noah', 'Mia', 'Ethan', 'Sofia', 'Lucas', 'Zara', 'Omar', 'Priya', 'Kenji', 'Elena', 'Marcus', 'Nadia', 'Tariq', 'Ines'];
const LAST_NAMES = ['Chen', 'Okafor', 'Rossi', 'Nguyen', 'Kim', 'Silva', 'Petrov', 'Haddad', 'Larsson', 'Diallo', 'Suzuki', 'Fischer'];
const COUNTRIES = ['United States', 'Germany', 'Singapore', 'Brazil', 'Nigeria', 'Japan', 'United Kingdom', 'UAE', 'India', 'Canada'];
const TIERS: AdminUser['tier'][] = ['Standard', 'Standard', 'Standard', 'VIP', 'Institutional'];
const KYC: AdminUser['kycStatus'][] = ['Verified', 'Verified', 'Verified', 'Pending', 'Rejected'];
const STATUS: AdminUser['status'][] = ['Active', 'Active', 'Active', 'Active', 'Suspended', 'Banned'];

function generateUsers(count: number): AdminUser[] {
  const random = createSeededRandom(1001);
  return Array.from({ length: count }, (_, i) => {
    const first = pick(random, FIRST_NAMES);
    const last = pick(random, LAST_NAMES);
    const joinedDaysAgo = randomInt(random, 5, 720);
    return {
      id: `usr-${1000 + i}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`,
      tier: pick(random, TIERS),
      kycStatus: pick(random, KYC),
      status: pick(random, STATUS),
      balance: randomFloat(random, 50, 250000, 2),
      country: pick(random, COUNTRIES),
      joined: `${joinedDaysAgo}d ago`,
    };
  });
}

export const users = generateUsers(56);
