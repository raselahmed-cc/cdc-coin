export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: 'All Users' | 'VIP' | 'Institutional' | 'Internal';
  status: 'Draft' | 'Scheduled' | 'Published';
  publishAt: string;
  author: string;
}

export const initialAnnouncements: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Genesis Vault staking pool opens for deposits',
    body: 'The Genesis Vault pool opens for pre-staking on Friday with a 24.1% introductory APY.',
    audience: 'All Users',
    status: 'Published',
    publishAt: '3d ago',
    author: 'Ava Chen',
  },
  {
    id: 'ann-2',
    title: 'Scheduled maintenance window',
    body: 'Withdrawals will briefly pause during infrastructure maintenance this weekend.',
    audience: 'All Users',
    status: 'Scheduled',
    publishAt: 'in 2 days',
    author: 'Marcus Fischer',
  },
  {
    id: 'ann-3',
    title: 'New institutional custody tier',
    body: 'Institutional accounts now get dedicated custody controls and reporting.',
    audience: 'Institutional',
    status: 'Published',
    publishAt: '9d ago',
    author: 'Priya Suzuki',
  },
  {
    id: 'ann-4',
    title: 'Internal: Q3 compliance review checklist',
    body: 'Compliance review checklist for the audit team ahead of the Q3 close.',
    audience: 'Internal',
    status: 'Draft',
    publishAt: 'not scheduled',
    author: 'Nadia Haddad',
  },
];
