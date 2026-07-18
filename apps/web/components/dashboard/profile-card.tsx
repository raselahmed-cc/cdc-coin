import { profile } from '@/lib/mock-data';
import { cardClass, mutedTextClass, tileClass } from '@/lib/ui';
import { shortenAddress } from '@/lib/hooks/use-wallet';

export function ProfileCard({ walletAddress }: { walletAddress: string | null }) {
  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Profile</h2>
        <button className="text-sm font-medium text-cyan-600 dark:text-cyan-400">Edit</button>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-lg font-semibold">{profile.name}</p>
          <p className={`text-sm ${mutedTextClass}`}>{profile.role}</p>
          <p className={`text-sm ${mutedTextClass}`}>{profile.email}</p>
          <p className={`text-xs ${mutedTextClass}`}>{profile.joined}</p>
        </div>
        <div className={tileClass}>
          <p className={`text-sm ${mutedTextClass}`}>Primary wallet</p>
          <p className="font-semibold">{walletAddress ? shortenAddress(walletAddress) : 'Not connected'}</p>
        </div>
      </div>
    </section>
  );
}
