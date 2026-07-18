import { gql } from '@apollo/client';

/**
 * Matches the resolvers actually exposed by apps/api today (auth, users and
 * notifications modules each expose a *Health query). Every operational
 * dashboard page (users, wallets, treasury, transactions, staking, rewards,
 * analytics, audit logs...) still runs on lib/mock/* until the API grows
 * real admin queries for them.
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
