'use client';

import { ApolloProvider } from '@apollo/client';
import { getApolloClient } from '@/lib/apollo-client';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { RoleProvider } from '@/lib/rbac';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ApolloProvider client={getApolloClient()}>
      <ThemeProvider>
        <RoleProvider>{children}</RoleProvider>
      </ThemeProvider>
    </ApolloProvider>
  );
}
