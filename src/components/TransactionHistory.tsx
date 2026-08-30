import { Receipt } from 'lucide-react';
import type { Transaction } from '@/types';
import { formatRupees } from '@/utils/pricing';
import { getAllTransactions, clearTransactions } from '@/services/transactionService';
import { useLanguage } from '@/LanguageContext';

export function TransactionHistory({ onBack }: { onBack: () => void }) {
  const transactions = getAllTransactions();
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-2xl text-center">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#e4f0fd] text-[#1764bd]">
        <Receipt size={28} />
      </div>
      <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-4xl">{t.transactionHistory}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#71859a]">{t.recentTransactions}</p>

      {transactions.length === 0 ? (
        <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#dce5ee] bg-white p-8 text-sm font-semibold text-[#8192a4] shadow-sm">
          {t.noTransactions}
        </div>
      ) : (
        <div className="mx-auto mt-8 max-w-2xl space-y-3 text-left">
          {transactions.map((transaction) => (
            <div key={transaction.id} className="rounded-xl border border-[#dce5ee] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#173a63]">{transaction.filename}</p>
                  <p className="text-xs text-[#8192a4]">{new Date(transaction.datetime).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <strong className="text-lg text-[#173a63]">{formatRupees(transaction.amount)}</strong>
                  <p className="text-xs font-semibold text-[#299b51]">{transaction.status}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-[#8192a4]">
                <span>{transaction.copies} {t.copiesLabel}</span>
                <span>{transaction.totalPages} {t.pages}</span>
                <span>{transaction.printType === 'bw' ? t.blackWhite : t.colour}</span>
                <span className="font-mono">{transaction.id}</span>
              </div>
            </div>
          ))}
          <button onClick={() => { clearTransactions(); window.location.reload(); }} className="mt-2 text-xs font-bold text-red-500 transition hover:text-red-700">
            {t.clearTransactions}
          </button>
        </div>
      )}

      <button onClick={onBack} className="mt-6 rounded-xl border border-[#a9bed2] bg-white px-6 py-3.5 text-sm font-extrabold text-[#1764bd] transition hover:bg-[#edf5fd]">
        {t.backToHome}
      </button>
    </div>
  );
}
