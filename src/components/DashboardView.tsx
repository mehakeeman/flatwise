import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { Expense, FlatGroup, NavigationTab, Settlement, UtilityLog } from '../types';
import { DebtSimplificationResult } from '../utils/debtSimplifier';
import {
  EXPENSE_CATEGORIES,
  formatPKR,
  formatShortDate,
  getCategoryColor,
  getCategoryShortLabel,
} from '../utils/formatters';
import { analyzeUtilities } from '../utils/utilityAnalysis';
import { Avatar } from './Avatar';

interface DashboardViewProps {
  flat: FlatGroup;
  expenses: Expense[];
  settlements: Settlement[];
  utilityLogs: UtilityLog[];
  debtSummary: DebtSimplificationResult;
  onNavigate: (tab: NavigationTab) => void;
  onOpenAddExpense: () => void;
  onSettleTransaction: (fromId: string, toId: string, amount: number) => void;
  onPreviewReceipt: (expense: Expense) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  flat,
  expenses,
  utilityLogs,
  debtSummary,
  onNavigate,
  onOpenAddExpense,
  onSettleTransaction,
  onPreviewReceipt,
}) => {
  const activeMemberBalance = useMemo(() => {
    return (
      debtSummary.balances.find((b) => b.memberId === flat.activeMemberId) ??
      debtSummary.balances[0]
    );
  }, [debtSummary.balances, flat.activeMemberId]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    EXPENSE_CATEGORIES.forEach((c) => totals.set(c, 0));
    for (const exp of expenses) {
      totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.totalAmount);
    }
    const maxVal = Math.max(1, ...Array.from(totals.values()));
    return EXPENSE_CATEGORIES.map((category) => ({
      category,
      shortLabel: getCategoryShortLabel(category),
      amount: totals.get(category) ?? 0,
      percent:
        debtSummary.totalFlatSpend > 0
          ? Math.round(((totals.get(category) ?? 0) / debtSummary.totalFlatSpend) * 100)
          : 0,
      barWidth: Math.round(((totals.get(category) ?? 0) / maxVal) * 100),
      color: getCategoryColor(category),
    })).sort((a, b) => b.amount - a.amount);
  }, [expenses, debtSummary.totalFlatSpend]);

  const electricitySummary = useMemo(
    () => analyzeUtilities(utilityLogs, 'Electricity'),
    [utilityLogs]
  );
  const gasSummary = useMemo(() => analyzeUtilities(utilityLogs, 'Gas'), [utilityLogs]);

  const latestElec = electricitySummary.logs[electricitySummary.logs.length - 1];
  const latestGas = gasSummary.logs[gasSummary.logs.length - 1];
  const activeSpike = latestElec?.isSpike ? latestElec : latestGas?.isSpike ? latestGas : null;

  const memberMap = useMemo(() => {
    const map = new Map(flat.members.map((m) => [m.id, m]));
    return map;
  }, [flat.members]);

  const maxAbsBalance = Math.max(
    1,
    ...debtSummary.balances.map((b) => Math.abs(b.netBalance))
  );

  return (
    <div className="space-y-6">
      {/* Top 4-Column KPI Strip */}
      <section
        aria-label="Flat financial summary"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Total Flat Spend</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {formatPKR(debtSummary.totalFlatSpend)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400 font-mono tabular-nums">
            {expenses.length} logged bills · {flat.members.length} roommates
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">
            {activeMemberBalance ? `${activeMemberBalance.member.name}'s Net Balance` : 'Net Balance'}
          </p>
          <p
            className={`mt-2 text-2xl font-display font-bold font-mono tabular-nums ${
              !activeMemberBalance || Math.abs(activeMemberBalance.netBalance) < 1
                ? 'text-slate-100'
                : activeMemberBalance.netBalance > 0
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          >
            {activeMemberBalance
              ? activeMemberBalance.netBalance > 0
                ? `+${formatPKR(activeMemberBalance.netBalance)}`
                : formatPKR(activeMemberBalance.netBalance)
              : 'Rs. 0'}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {!activeMemberBalance || Math.abs(activeMemberBalance.netBalance) < 1
              ? 'All settled up'
              : activeMemberBalance.netBalance > 0
              ? 'Owed to you by flatmates'
              : 'You owe to flatmates'}
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Pending Settlements</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {formatPKR(debtSummary.totalPendingCashFlow)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {debtSummary.transactions.length === 0
              ? 'Zero transfers needed'
              : `${debtSummary.transactions.length} simplified ${
                  debtSummary.transactions.length === 1 ? 'transfer' : 'transfers'
                }`}
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-400">Latest Utility Cycle</p>
            {activeSpike ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
          </div>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {latestElec ? formatPKR(latestElec.billAmount) : 'No Logs'}
          </p>
          <p
            className={`mt-1.5 text-xs ${
              activeSpike ? 'text-rose-400' : 'text-slate-400'
            }`}
          >
            {activeSpike
              ? `${activeSpike.provider} spike: +${activeSpike.percentVsAvg}% vs average`
              : latestElec
              ? `${latestElec.unitsConsumed} ${latestElec.unitLabel} · ${latestElec.monthLabel}`
              : 'Add IESCO or SNGPL bill'}
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Roommate Balances + Simplified Transfers */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6 flex-1">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-100">
                  Roommate Net Balances
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Emerald indicates net credit; coral indicates net amount owed
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('debt-simplifier')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Simplifier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-800/70 mt-2">
              {debtSummary.balances.map((item) => {
                const isPositive = item.netBalance > 1;
                const isNegative = item.netBalance < -1;
                const widthPct = Math.max(
                  4,
                  Math.round((Math.abs(item.netBalance) / maxAbsBalance) * 100)
                );

                return (
                  <div key={item.memberId} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar member={item.member} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-100 truncate">
                              {item.member.name}
                            </span>
                            {item.memberId === flat.activeMemberId && (
                              <span className="text-[11px] font-mono text-emerald-400">
                                (You)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                            Paid {formatPKR(item.totalPaid)} · Share {formatPKR(item.totalShare)}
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
                            ? `+${formatPKR(item.netBalance)}`
                            : isNegative
                            ? formatPKR(item.netBalance)
                            : 'Rs. 0'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {isPositive ? 'Owed to them' : isNegative ? 'Owes flat' : 'Settled'}
                        </p>
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-slate-800/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isPositive
                            ? 'bg-emerald-500'
                            : isNegative
                            ? 'bg-rose-500'
                            : 'bg-slate-600'
                        }`}
                        style={{ width: `${Math.abs(item.netBalance) < 1 ? 0 : widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Simplified Who Owes Whom Quick Ledger */}
          <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-100">
                  Simplified Settlement Plan
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Minimum cash-flow transfers required to clear all balances
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {debtSummary.transactions.length} active
              </span>
            </div>

            {debtSummary.transactions.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-sm font-medium text-slate-200">
                  Everyone in {flat.name} is settled up
                </p>
                <p className="text-xs text-slate-400">
                  Log a new expense whenever someone covers a bill or grocery run.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 mt-1">
                {debtSummary.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar member={tx.fromMember} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm text-slate-200">
                          <span className="font-semibold text-rose-300">
                            {tx.fromMember.name}
                          </span>{' '}
                          <span className="text-slate-400">owes</span>{' '}
                          <span className="font-semibold text-emerald-300">
                            {tx.toMember.name}
                          </span>
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-400">
                          Optimal direct transfer
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-100">
                        {formatPKR(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSettleTransaction(tx.fromId, tx.toId, tx.amount)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition-colors whitespace-nowrap shrink-0"
                      >
                        Mark as Settled
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Category Spending Breakdown & Recent Activity */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-100">
                  Spend by Category
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pakistani flat & utility cost distribution
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAddExpense}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Bill
              </button>
            </div>

            <div className="space-y-3.5 mt-4">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">{item.shortLabel}</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {formatPKR(item.amount)}{' '}
                      <span className="text-slate-500">({item.percent}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-800/70 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.amount > 0 ? Math.max(3, item.barWidth) : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6 flex-1">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <h2 className="text-base font-display font-semibold text-slate-100">
                Recent Expenses
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {expenses.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-300">No expenses logged for this flat yet.</p>
                <button
                  type="button"
                  onClick={onOpenAddExpense}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                >
                  Log First Expense
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 mt-1">
                {expenses.slice(0, 5).map((exp) => {
                  const payer = memberMap.get(exp.paidById);
                  return (
                    <div
                      key={exp.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {exp.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5 truncate">
                          <span>{getCategoryShortLabel(exp.category)}</span>
                          <span aria-hidden="true">·</span>
                          <span>Paid by {payer?.name ?? 'Roommate'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatShortDate(exp.date)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {exp.receiptUrl && (
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(exp)}
                            title="View attached meter or receipt proof"
                            className="p-1.5 rounded-md text-slate-400 hover:text-emerald-400 hover:bg-slate-800/60 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <span className="text-sm font-mono font-semibold tabular-nums text-slate-100">
                          {formatPKR(exp.totalAmount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
