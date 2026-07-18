'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* eslint-disable no-unused-vars -- parameter names in these type-only signatures document the
   EIP-1193 provider shape; the base no-unused-vars rule doesn't understand TS call signatures. */
interface EthereumProvider {
  request: (rpcCall: { method: string; params?: unknown[] }) => Promise<unknown>;
  on: (eventName: string, handler: (...eventArgs: unknown[]) => void) => void;
  removeListener: (eventName: string, handler: (...eventArgs: unknown[]) => void) => void;
  isMetaMask?: boolean;
}
/* eslint-enable no-unused-vars */

declare global {
  // eslint-disable-next-line no-unused-vars -- ambient augmentation of the global Window type
  interface Window {
    ethereum?: EthereumProvider;
  }
}

type WalletStatus = 'unavailable' | 'disconnected' | 'connecting' | 'connected';

interface WalletContextValue {
  status: WalletStatus;
  address: string | null;
  chainId: string | null;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>('disconnected');
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.ethereum) {
      setStatus('unavailable');
      return;
    }

    const provider = window.ethereum;

    const handleAccountsChanged = (...args: unknown[]) => {
      const accounts = args[0] as string[];
      if (accounts.length === 0) {
        setStatus('disconnected');
        setAddress(null);
      } else {
        setStatus('connected');
        setAddress(accounts[0]);
      }
    };

    const handleChainChanged = (...args: unknown[]) => {
      setChainId(args[0] as string);
    };

    provider.on('accountsChanged', handleAccountsChanged);
    provider.on('chainChanged', handleChainChanged);

    provider
      .request({ method: 'eth_accounts' })
      .then((accounts) => {
        const list = accounts as string[];
        if (list.length > 0) {
          setStatus('connected');
          setAddress(list[0]);
        }
      })
      .catch(() => undefined);

    provider
      .request({ method: 'eth_chainId' })
      .then((id) => setChainId(id as string))
      .catch(() => undefined);

    return () => {
      provider.removeListener('accountsChanged', handleAccountsChanged);
      provider.removeListener('chainChanged', handleChainChanged);
    };
  }, []);

  const connect = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      setStatus('unavailable');
      setError('No injected wallet found. Install MetaMask or another EIP-1193 wallet.');
      return;
    }

    setStatus('connecting');
    setError(null);

    try {
      const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      const id = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
      setAddress(accounts[0] ?? null);
      setChainId(id);
      setStatus(accounts.length > 0 ? 'connected' : 'disconnected');
    } catch (err) {
      setStatus('disconnected');
      setError(err instanceof Error ? err.message : 'Wallet connection was rejected.');
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setStatus(typeof window !== 'undefined' && window.ethereum ? 'disconnected' : 'unavailable');
  }, []);

  const value = useMemo(
    () => ({ status, address, chainId, error, connect, disconnect }),
    [status, address, chainId, error, connect, disconnect]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within a WalletProvider');
  return ctx;
}

export { shortenAddress };
