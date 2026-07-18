'use client';

import { useWallet } from '@/lib/hooks/use-wallet';
import { profile } from '@/lib/mock-data';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { PortfolioOverview } from '@/components/dashboard/portfolio-overview';
import { TransactionsPanel } from '@/components/dashboard/transactions-panel';
import { StakingPanel } from '@/components/dashboard/staking-panel';
import { RewardsPanel } from '@/components/dashboard/rewards-panel';
import { NotificationsPanel } from '@/components/dashboard/notifications-panel';
import { ProfileCard } from '@/components/dashboard/profile-card';
import { SystemStatusPanel } from '@/components/dashboard/system-status-panel';

export default function DashboardPage() {
  const { address } = useWallet();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <DashboardHeader name={profile.name} />

        <PortfolioOverview walletAddress={address} />

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <TransactionsPanel />
          <div className="space-y-6">
            <StakingPanel />
            <RewardsPanel />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <NotificationsPanel />
          <SystemStatusPanel />
        </section>

        <ProfileCard walletAddress={address} />
      </div>
    </main>
  );
}
