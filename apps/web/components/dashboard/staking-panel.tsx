'use client';

import { useState } from 'react';
import { stakingPools } from '@/lib/mock-data';
import { cardClass, mutedTextClass, statusTone, tileClass } from '@/lib/ui';
import { useWallet } from '@/lib/hooks/use-wallet';

export function StakingPanel() {
  const { status } = useWallet();
  const [staked, setStaked] = useState<Record<string, boolean>>({});

  return (
    <div className={cardClass}>
      <h2 className="text-xl font-semibold">Staking</h2>
      <div className="mt-4 space-y-3">
        {stakingPools.map((pool) => {
          const justStaked = staked[pool.name];
          return (
            <div key={pool.name} className={tileClass}>
              <div className="flex items-center justify-between">
                <p className="font-medium">{pool.name}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone(pool.status)}`}>
                  {pool.status}
                </span>
              </div>
              <p className={`mt-2 text-sm ${mutedTextClass}`}>APY {pool.apy} · TVL {pool.tvl}</p>
              <p className={`text-sm ${mutedTextClass}`}>Your stake: {pool.staked}</p>
              <button
                disabled={pool.status !== 'Live' || status !== 'connected'}
                onClick={() => setStaked((current) => ({ ...current, [pool.name]: true }))}
                title={status !== 'connected' ? 'Connect a wallet to stake' : undefined}
                className="mt-3 w-full rounded-full bg-cyan-500/10 py-2 text-sm font-semibold text-cyan-600 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-cyan-400"
              >
                {justStaked ? 'Stake queued ✓' : 'Stake'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
