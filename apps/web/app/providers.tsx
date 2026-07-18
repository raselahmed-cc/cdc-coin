'use client';

import { ApolloProvider } from '@apollo/client';
import { getApolloClient } from '@/lib/apollo-client';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { WalletProvider } from '@/lib/hooks/use-wallet';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ApolloProvider client={getApolloClient()}>
      <ThemeProvider>
        <WalletProvider>{children}</WalletProvider>
      </ThemeProvider>
    </ApolloProvider>
  );
}
