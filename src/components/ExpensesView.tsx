import React, { useMemo, useState } from 'react';
import { Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Expense, ExpenseCategory, Roommate } from '../types';
import {
  EXPENSE_CATEGORIES,
  formatPKR,
  formatShortDate,
  getCategoryShortLabel,
} from '../utils/formatters';
import { Avatar } from './Avatar';

interface ExpensesViewProps {
  expenses: Expense[];
  members: Roommate[];
  onOpenAddExpense: () => void;
  onDeleteExpense: (expenseId: string) => void;
  onPreviewReceipt: (expense: Expense) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  members,
  onOpenAddExpense,
  onDeleteExpense,
  onPreviewReceipt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [payerFilter, setPayerFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
      if (payerFilter !== 'all' && exp.paidById !== payerFilter) return false;
      if (!q) return true;
      const payerName = memberMap.get(exp.paidById)?.name.toLowerCase() ?? '';
      return (
        exp.title.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        payerName.includes(q) ||
        (exp.notes?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [expenses, categoryFilter, payerFilter, searchQuery, memberMap]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, e) => sum + e.totalAmount, 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar: Search, Category Filters & Payer Dropdown */}
      <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bills, sabzi runs, or notes..."
              aria-label="Search expenses"
              className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg pl-10 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              aria-label="Filter by payer"
              value={payerFilter}
              onChange={(e) => setPayerFilter(e.target.value)}
              className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Paid by: Everyone</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  Paid by: {m.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Expense
            </button>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'bg-[#0B0F17] text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            All Categories
          </button>
          {EXPENSE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-[#0B0F17] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {getCategoryShortLabel(cat)}
            </button>
          ))}
        </div>
      </section>

      {/* Summary Bar */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>
          Showing <strong className="text-slate-200 font-mono tabular-nums">{filtered.length}</strong>{' '}
          {filtered.length === 1 ? 'expense' : 'expenses'}
        </span>
        <span className="font-mono tabular-nums">
          Filtered Total:{' '}
          <strong className="text-slate-100">{formatPKR(filteredTotal)}</strong>
        </span>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-200">
            No matching expenses found
          </p>
          <p className="text-xs text-slate-400">
            Adjust your filters or log a new flat expense or grocery run.
          </p>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-[#111824] border border-slate-800/90 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0E141F]">
                    <th className="py-3 px-4">Expense & Split</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Paid By</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Proof / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {filtered.map((exp) => {
                    const payer = memberMap.get(exp.paidById);
                    return (
                      <tr
                        key={exp.id}
                        className="hover:bg-slate-800/25 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-100">{exp.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {exp.splitMethod === 'equal'
                              ? `Equal split (${exp.splits.length} roommates)`
                              : exp.splitMethod === 'exact'
                              ? `Custom PKR split (${exp.splits.length} roommates)`
                              : `Percentage split (${exp.splits.length} roommates)`}
                            {exp.notes ? ` · ${exp.notes}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                          {getCategoryShortLabel(exp.category)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {payer && <Avatar member={payer} size="xs" />}
                            <span className="text-xs font-medium text-slate-200">
                              {payer?.name ?? 'Unknown'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          {formatShortDate(exp.date)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-100 whitespace-nowrap">
                          {formatPKR(exp.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {exp.receiptUrl && (
                              <button
                                type="button"
                                onClick={() => onPreviewReceipt(exp)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Proof
                              </button>
                            )}
                            {confirmDeleteId === exp.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteExpense(exp.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 rounded text-xs font-medium bg-rose-600 text-white hover:bg-rose-500"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded text-xs text-slate-400 hover:text-slate-200"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(exp.id)}
                                aria-label={`Delete ${exp.title}`}
                                className="p-1.5 text-slate-500 hover:text-rose-400 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden space-y-3">
            {filtered.map((exp) => {
              const payer = memberMap.get(exp.paidById);
              return (
                <div
                  key={exp.id}
                  className="bg-[#111824] border border-slate-800/90 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100">{exp.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {getCategoryShortLabel(exp.category)} · {formatShortDate(exp.date)}
                      </p>
                    </div>
                    <span className="text-sm font-mono font-semibold tabular-nums text-slate-100 shrink-0">
                      {formatPKR(exp.totalAmount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      {payer && <Avatar member={payer} size="xs" />}
                      <span>Paid by {payer?.name ?? 'Roommate'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {exp.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => onPreviewReceipt(exp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-emerald-400 bg-emerald-500/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Proof
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        aria-label={`Delete ${exp.title}`}
                        className="p-1.5 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
