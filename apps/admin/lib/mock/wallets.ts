import { createSeededRandom, pick, randomFloat, randomInt } from './seed';
import { users } from './users';

export interface AdminWallet {
  id: string;
  address: string;
  owner: string;
  chain: 'Ethereum' | 'Polygon' | 'BSC' | 'Solana';
  balance: number;
  status: 'Active' | 'Frozen';
  riskScore: 'Low' | 'Medium' | 'High';
  lastActivity: string;
}

const CHAINS: AdminWallet['chain'][] = ['Ethereum', 'Polygon', 'BSC', 'Solana'];
const RISK: AdminWallet['riskScore'][] = ['Low', 'Low', 'Low', 'Medium', 'High'];
const HEX = '0123456789abcdef';

function randomAddress(random: () => number): string {
  let address = '0x';
  for (let i = 0; i < 40; i++) address += HEX[Math.floor(random() * HEX.length)];
  return address;
}

function generateWallets(count: number): AdminWallet[] {
  const random = createSeededRandom(2002);
  return Array.from({ length: count }, (_, i) => {
    const owner = pick(random, users);
    const isFrozen = random() < 0.08;
    return {
      id: `wal-${2000 + i}`,
      address: randomAddress(random),
      owner: owner.name,
      chain: pick(random, CHAINS),
      balance: randomFloat(random, 0, 180000, 2),
      status: isFrozen ? 'Frozen' : 'Active',
      riskScore: pick(random, RISK),
      lastActivity: `${randomInt(random, 1, 96)}h ago`,
    };
  });
}

export const wallets = generateWallets(48);
