'use client';

import { useMemo, useState } from 'react';
import { rewards as initialRewards, type RewardEntry } from '@/lib/mock-data';
import { cardClass, mutedTextClass, statusTone, tileClass } from '@/lib/ui';

export function RewardsPanel() {
  const [rewards, setRewards] = useState<RewardEntry[]>(initialRewards);

  const claimableTotal = useMemo(
    () =>
      rewards
        .filter((reward) => reward.status === 'Claimable')
        .reduce((sum, reward) => sum + Number(reward.amount.replace(/[^0-9.]/g, '')), 0),
    [rewards]
  );

  const claimAll = () => {
    setRewards((current) => current.map((reward) => (reward.status === 'Claimable' ? { ...reward, status: 'Claimed' } : reward)));
  };

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Rewards</h2>
        <button
          onClick={claimAll}
          disabled={claimableTotal === 0}
          className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400"
        >
          Claim all (${claimableTotal.toFixed(2)})
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {rewards.map((reward) => (
          <div key={reward.id} className={`flex items-center justify-between ${tileClass}`}>
            <div>
              <p className="font-medium">{reward.source}</p>
              <p className={`text-sm ${mutedTextClass}`}>{reward.unlocksAt ? `Unlocks ${reward.unlocksAt}` : reward.status}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold">{reward.amount}</p>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone(reward.status)}`}>
                {reward.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
