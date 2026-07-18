export interface ChainEventJobPayload {
  network: string;
  contractAddress: string;
  eventName: string;
  blockNumber: string;
  transactionHash: string;
  logIndex: number;
  args: Record<string, string>;
}
