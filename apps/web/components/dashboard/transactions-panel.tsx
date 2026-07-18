'use client';

import { useState } from 'react';
import { transactions } from '@/lib/mock-data';
import { cardClass, mutedTextClass, statusTone, tileClass } from '@/lib/ui';

const PAGE_SIZE = 3;

export function TransactionsPanel() {
  const [visible, setVisible] = useState(PAGE_SIZE);

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Transactions</h2>
        {visible < transactions.length ? (
          <button
            onClick={() => setVisible(transactions.length)}
            className="text-sm font-medium text-cyan-600 dark:text-cyan-400"
          >
            View all
          </button>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        {transactions.slice(0, visible).map((tx) => (
          <div key={tx.id} className={`flex items-center justify-between ${tileClass}`}>
            <div>
              <p className="font-medium">{tx.type}</p>
              <p className={`text-sm ${mutedTextClass}`}>{tx.time}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold">{tx.amount}</p>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone(tx.status)}`}>
                {tx.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
