import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { FlatGroup, Settlement } from '../types';
import { DebtSimplificationResult } from '../utils/debtSimplifier';
import { formatDateTime, formatPKR } from '../utils/formatters';
import { Avatar } from './Avatar';

interface DebtSimplifierViewProps {
  flat: FlatGroup;
  debtSummary: DebtSimplificationResult;
  settlements: Settlement[];
  onSettleTransaction: (fromId: string, toId: string, amount: number) => void;
  onRemoveSettlement: (settlementId: string) => void;
}

export const DebtSimplifierView: React.FC<DebtSimplifierViewProps> = ({
  flat,
  debtSummary,
  settlements,
  onSettleTransaction,
  onRemoveSettlement,
}) => {
  const memberMap = useMemo(
    () => new Map(flat.members.map((m) => [m.id, m])),
    [flat.members]
  );

  const savedTransfers = Math.max(
    0,
    debtSummary.rawPairwiseCount - debtSummary.transactions.length
  );

  return (
    <div className="space-y-6">
      {/* Algorithm Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Optimal Transfers Needed</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-emerald-400">
            {debtSummary.transactions.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {savedTransfers > 0
              ? `Simplified down from ${debtSummary.rawPairwiseCount} raw pairwise debts`
              : 'Minimum cash-flow settlement path'}
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Total Cash Flow to Settle</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {formatPKR(debtSummary.totalPendingCashFlow)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Across {flat.members.length} roommates in {flat.name}
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Recorded Settlements</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {settlements.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {formatPKR(settlements.reduce((s, item) => s + item.amount, 0))} cleared so far
          </p>
        </div>
      </section>

      {/* Main Ledger: Who Owes Whom + Balance Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Actionable Simplified Transfers */}
        <section className="xl:col-span-7 bg-[#111824] border border-slate-800/90 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-800/80">
            <h2 className="text-base font-display font-semibold text-slate-100">
              Who Owes Whom
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click Mark as Settled once a roommate pays via Raast, JazzCash, SadaPay, or cash
            </p>
          </div>

          {debtSummary.transactions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-base font-display font-semibold text-slate-100">
                All flat balances are settled
              </p>
              <p className="text-xs text-slate-400">
                No pending transfers remain among roommates.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 mt-2">
              {debtSummary.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar member={tx.fromMember} size="md" />
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                    <Avatar member={tx.toMember} size="md" />
                    <div className="min-w-0 pl-1">
                      <p className="text-sm font-medium text-slate-100">
                        <span className="text-rose-300 font-semibold">
                          {tx.fromMember.name}
                        </span>{' '}
                        owes{' '}
                        <span className="text-emerald-300 font-semibold">
                          {tx.toMember.name}
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">
                        Direct settlement clears net ledger gap
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <span className="text-base font-mono font-bold tabular-nums text-slate-100">
                      {formatPKR(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSettleTransaction(tx.fromId, tx.toId, tx.amount)}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Mark as Settled
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Detailed Roommate Position Table */}
        <section className="xl:col-span-5 bg-[#111824] border border-slate-800/90 rounded-xl p-6">
          <div className="pb-4 border-b border-slate-800/80">
            <h2 className="text-base font-display font-semibold text-slate-100">
              Position Breakdown
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Total paid vs. total share including settled transfers
            </p>
          </div>

          <div className="divide-y divide-slate-800/70 mt-2">
            {debtSummary.balances.map((b) => {
              const isPositive = b.netBalance > 1;
              const isNegative = b.netBalance < -1;
              return (
                <div key={b.memberId} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar member={b.member} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 truncate">
                        {b.member.name}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-400">
                        Paid {formatPKR(b.totalPaid)} · Share {formatPKR(b.totalShare)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-mono font-semibold tabular-nums ${
                        isPositive
                          ? 'text-emerald-400'
                          : isNegative
                          ? 'text-rose-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {isPositive
                        ? `+${formatPKR(b.netBalance)}`
                        : isNegative
                        ? formatPKR(b.netBalance)
                        : 'Rs. 0'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isPositive ? 'Receives' : isNegative ? 'Owes' : 'Even'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recorded Settlements History */}
      <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              Settlement History
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Completed transfers persisted in your flat ledger
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {settlements.length} recorded
          </span>
        </div>

        {settlements.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No settlements recorded yet. Use Mark as Settled above after a transfer.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/70 mt-1">
            {settlements.map((s) => {
              const from = memberMap.get(s.fromId);
              const to = memberMap.get(s.toId);
              return (
                <div
                  key={s.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="text-slate-200">
                      <span className="font-medium">{from?.name ?? 'Roommate'}</span>{' '}
                      <span className="text-slate-400">paid</span>{' '}
                      <span className="font-medium">{to?.name ?? 'Roommate'}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                      {formatDateTime(s.settledAt)}
                      {s.note ? ` · ${s.note}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-semibold tabular-nums text-emerald-400">
                      {formatPKR(s.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveSettlement(s.id)}
                      title="Undo settlement"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Undo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
