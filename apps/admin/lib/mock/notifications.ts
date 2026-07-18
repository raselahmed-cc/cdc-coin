export interface AdminNotification {
  id: string;
  severity: 'Info' | 'Warning' | 'Critical';
  title: string;
  detail: string;
  time: string;
  read: boolean;
  source: string;
}

export const initialAdminNotifications: AdminNotification[] = [
  { id: 'an-1', severity: 'Critical', title: 'Wallet risk score spike', detail: '4 wallets crossed into High risk in the last hour.', time: '12m ago', read: false, source: 'Risk engine' },
  { id: 'an-2', severity: 'Warning', title: 'Withdrawal queue backing up', detail: 'Pending withdrawals above the 15-minute SLA threshold.', time: '38m ago', read: false, source: 'Treasury' },
  { id: 'an-3', severity: 'Info', title: 'KYC batch completed', detail: '212 KYC submissions processed overnight.', time: '2h ago', read: false, source: 'Compliance' },
  { id: 'an-4', severity: 'Warning', title: 'Staking pool nearing cap', detail: 'Genesis Vault is at 91% of its TVL cap.', time: '5h ago', read: true, source: 'Staking' },
  { id: 'an-5', severity: 'Info', title: 'Scheduled announcement published', detail: 'The maintenance window announcement went live.', time: '1d ago', read: true, source: 'Content' },
];
