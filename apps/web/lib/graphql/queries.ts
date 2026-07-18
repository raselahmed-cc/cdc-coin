import { gql } from '@apollo/client';

/**
 * Matches the resolvers actually exposed by apps/api today (auth, users and
 * notifications modules each expose a *Health query). Portfolio, staking,
 * transaction and reward resolvers don't exist on the backend yet, so those
 * sections of the dashboard fall back to lib/mock-data.ts until the API
 * grows real queries for them.
 */
export const SYSTEM_STATUS_QUERY = gql`
  query SystemStatus {
    authHealth
    usersHealth
    notificationsHealth
  }
`;

export interface SystemStatusResult {
  authHealth: string;
  usersHealth: string;
  notificationsHealth: string;
}
