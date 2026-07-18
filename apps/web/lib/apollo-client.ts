import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { siteConfig } from '@/app/config';

let client: ApolloClient<unknown> | null = null;

export function getApolloClient(): ApolloClient<unknown> {
  if (!client) {
    client = new ApolloClient({
      link: new HttpLink({ uri: siteConfig.graphqlUrl }),
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: { fetchPolicy: 'cache-and-network' },
      },
    });
  }
  return client;
}
