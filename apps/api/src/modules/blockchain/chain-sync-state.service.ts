import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/prisma.service';

const NAMESPACE = 'blockchain';

/** Persists the last processed block per network in the generic Setting
 * table so the transaction listener can resume a catch-up scan after a
 * restart instead of re-scanning from genesis or missing blocks.
 *
 * Uses findFirst + create/update rather than the namespace_key_userId
 * compound-unique lookup: Prisma's generated type for that key requires a
 * non-null userId even though the column is nullable, so a null-scoped
 * (global, not per-user) setting can't be addressed through it directly. */
@Injectable()
export class ChainSyncStateService {
  constructor(private readonly prisma: PrismaService) {}

  private key(network: string): string {
    return `lastProcessedBlock:${network}`;
  }

  async getLastProcessedBlock(network: string): Promise<bigint | null> {
    const setting = await this.prisma.setting.findFirst({
      where: { namespace: NAMESPACE, key: this.key(network), userId: null },
    });
    const value = setting?.value as { block?: string } | null;
    return value?.block ? BigInt(value.block) : null;
  }

  async setLastProcessedBlock(network: string, block: bigint): Promise<void> {
    const existing = await this.prisma.setting.findFirst({
      where: { namespace: NAMESPACE, key: this.key(network), userId: null },
    });

    if (existing) {
      await this.prisma.setting.update({ where: { id: existing.id }, data: { value: { block: block.toString() } } });
    } else {
      await this.prisma.setting.create({
        data: { namespace: NAMESPACE, key: this.key(network), value: { block: block.toString() } },
      });
    }
  }
}
