'use client';

import { shortenAddress, useWallet } from '@/lib/hooks/use-wallet';

export function WalletButton() {
  const { status, address, error, connect, disconnect } = useWallet();

  if (status === 'connected' && address) {
    return (
      <button
        onClick={disconnect}
        title="Disconnect wallet"
        className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
      >
        {shortenAddress(address)}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={connect}
        disabled={status === 'connecting'}
        className="rounded-full bg-slate-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-600 disabled:cursor-wait disabled:opacity-70 dark:bg-slate-700 dark:hover:bg-slate-600"
      >
        {status === 'connecting'
          ? 'Connecting...'
          : status === 'unavailable'
            ? 'Install wallet'
            : 'Connect wallet'}
      </button>
      {error ? <p className="text-xs text-rose-500">{error}</p> : null}
    </div>
  );
}
