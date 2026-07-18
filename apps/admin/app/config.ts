const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export const siteConfig = {
  apiUrl,
  graphqlUrl: `${apiUrl}/graphql`,
  wsUrl: apiUrl,
  wsNamespace: '/events',
};
