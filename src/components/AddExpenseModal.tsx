import React, { useMemo, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { SAMPLE_IESCO_METER, SAMPLE_SABZI_RECEIPT } from '../data/demoData';
import { Expense, ExpenseCategory, ExpenseSplit, Roommate, SplitMethod } from '../types';
import { EXPENSE_CATEGORIES, formatPKR } from '../utils/formatters';
import { Avatar } from './Avatar';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Roommate[];
  defaultPaidById: string;
  onSaveExpense: (expense: Omit<Expense, 'id' | 'flatId' | 'createdAt'>) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  members,
  defaultPaidById,
  onSaveExpense,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Daily Sabzi/Grocery');
  const [amountInput, setAmountInput] = useState('');
  const [paidById, setPaidById] = useState(defaultPaidById);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => members.map((m) => m.id));
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [receiptName, setReceiptName] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalAmount = Math.max(0, Number(amountInput) || 0);

  const computedSplits = useMemo<{ splits: ExpenseSplit[]; isValid: boolean; statusText: string }>(() => {
    const activeMembers = members.filter((m) => selectedIds.includes(m.id));
    if (activeMembers.length === 0) {
      return { splits: [], isValid: false, statusText: 'Select at least one roommate.' };
    }
    if (totalAmount <= 0) {
      return {
        splits: activeMembers.map((m) => ({ memberId: m.id, amount: 0 })),
        isValid: false,
        statusText: 'Enter an amount greater than Rs. 0.',
      };
    }

    if (splitMethod === 'equal') {
      const base = Math.floor(totalAmount / activeMembers.length);
      const remainder = Math.round(totalAmount - base * activeMembers.length);
      const splits = activeMembers.map((m, idx) => ({
        memberId: m.id,
        amount: base + (idx < remainder ? 1 : 0),
      }));
      return {
        splits,
        isValid: true,
        statusText: `${formatPKR(totalAmount / activeMembers.length)} per person`,
      };
    }

    if (splitMethod === 'exact') {
      const splits = activeMembers.map((m) => ({
        memberId: m.id,
        amount: Math.max(0, Math.round(Number(customValues[m.id]) || 0)),
      }));
      const allocated = splits.reduce((s, item) => s + item.amount, 0);
      const diff = Math.round(totalAmount - allocated);
      return {
        splits,
        isValid: Math.abs(diff) <= 1,
        statusText:
          diff === 0
            ? 'Exact split matches total'
            : diff > 0
            ? `${formatPKR(diff)} remaining to allocate`
            : `${formatPKR(Math.abs(diff))} over total`,
      };
    }

    // percentage
    const splits = activeMembers.map((m) => {
      const pct = Math.max(0, Number(customValues[m.id]) || 0);
      return {
        memberId: m.id,
        percentage: pct,
        amount: Math.round((totalAmount * pct) / 100),
      };
    });
    const totalPct = splits.reduce((s, item) => s + (item.percentage ?? 0), 0);
    const diffPct = Math.round((100 - totalPct) * 10) / 10;
    return {
      splits,
      isValid: Math.abs(diffPct) < 0.2,
      statusText:
        Math.abs(diffPct) < 0.2
          ? '100% allocated'
          : diffPct > 0
          ? `${diffPct}% remaining`
          : `${Math.abs(diffPct)}% over 100%`,
    };
  }, [members, selectedIds, totalAmount, splitMethod, customValues]);

  if (!isOpen) return null;

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSplitMethodChange = (method: SplitMethod) => {
    setSplitMethod(method);
    setErrorMsg(null);
    if (method === 'percentage') {
      const count = selectedIds.length || 1;
      const evenPct = (100 / count).toFixed(1).replace(/\.0$/, '');
      const next: Record<string, string> = {};
      selectedIds.forEach((id) => {
        next[id] = evenPct;
      });
      setCustomValues(next);
    } else if (method === 'exact' && totalAmount > 0) {
      const count = selectedIds.length || 1;
      const base = Math.floor(totalAmount / count);
      const next: Record<string, string> = {};
      selectedIds.forEach((id, idx) => {
        const rem = Math.round(totalAmount - base * count);
        next[id] = String(base + (idx < rem ? 1 : 0));
      });
      setCustomValues(next);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setReceiptUrl(dataUrl);
      setReceiptName(file.name);
    } catch {
      setErrorMsg('Could not read the selected image file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter an expense description (e.g., IESCO Bill or Sabzi Run).');
      return;
    }
    if (!computedSplits.isValid) {
      setErrorMsg(computedSplits.statusText);
      return;
    }

    onSaveExpense({
      title: title.trim(),
      category,
      totalAmount: Math.round(totalAmount),
      paidById,
      date,
      splitMethod,
      splits: computedSplits.splits,
      receiptUrl,
      receiptName,
      notes: notes.trim() || undefined,
    });

    // Reset and close
    setTitle('');
    setAmountInput('');
    setNotes('');
    setReceiptUrl(undefined);
    setReceiptName(undefined);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expense-title"
    >
      <div className="w-full max-w-2xl bg-[#111824] border border-slate-800 rounded-xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 id="add-expense-title" className="text-lg font-display font-semibold text-slate-100">
              Log Flat Expense
            </h2>
            <p className="text-xs text-slate-400">
              Split rent, utility bills, or daily grocery runs in PKR
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="exp-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                Expense Title
              </label>
              <input
                id="exp-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., IESCO Meter Bill, G-11 Sabzi Run, Nayatel Fiber"
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="exp-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="exp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exp-amount" className="block text-xs font-medium text-slate-300 mb-1.5">
                Total Amount (PKR)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                  Rs.
                </span>
                <input
                  id="exp-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg pl-11 pr-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="exp-paidby" className="block text-xs font-medium text-slate-300 mb-1.5">
                Paid By
              </label>
              <select
                id="exp-paidby"
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exp-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Split Method & Roommates */}
          <div className="pt-2 border-t border-slate-800/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">Split Method</span>
              <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
                {(
                  [
                    { id: 'equal', label: 'Equal' },
                    { id: 'exact', label: 'Exact (Rs.)' },
                    { id: 'percentage', label: 'Percentage (%)' },
                  ] as { id: SplitMethod; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSplitMethodChange(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      splitMethod === tab.id
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-800/70 border border-slate-800 rounded-lg bg-[#0B0F17]">
              {members.map((member) => {
                const isSelected = selectedIds.includes(member.id);
                const splitEntry = computedSplits.splits.find((s) => s.memberId === member.id);
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleMember(member.id)}
                        className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-0"
                      />
                      <Avatar member={member} size="xs" />
                      <span className="text-sm font-medium text-slate-200 truncate">
                        {member.name}
                      </span>
                    </label>

                    {isSelected ? (
                      splitMethod === 'equal' ? (
                        <span className="text-sm font-mono tabular-nums text-slate-300">
                          {formatPKR(splitEntry?.amount ?? 0)}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            step={splitMethod === 'percentage' ? '0.5' : '1'}
                            value={customValues[member.id] ?? ''}
                            onChange={(e) =>
                              setCustomValues((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
                            }
                            placeholder="0"
                            className="w-24 bg-[#111824] border border-slate-700 rounded-md px-2.5 py-1 text-right text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                          />
                          <span className="text-xs font-mono text-slate-400 w-16 text-right tabular-nums">
                            {splitMethod === 'percentage'
                              ? formatPKR(splitEntry?.amount ?? 0)
                              : 'PKR'}
                          </span>
                        </div>
                      )
                    ) : (
                      <span className="text-xs text-slate-500">Excluded</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">
                {selectedIds.length} of {members.length} roommates included
              </span>
              <span
                className={`font-mono tabular-nums ${
                  computedSplits.isValid ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {computedSplits.statusText}
              </span>
            </div>
          </div>

          {/* Receipt / Meter Proof Upload Preview Box */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                Receipt / Meter Proof Photo (Optional)
              </span>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setReceiptUrl(SAMPLE_IESCO_METER);
                    setReceiptName('iesco_meter_proof.jpg');
                  }}
                  className="text-slate-400 hover:text-emerald-400 transition-colors"
                >
                  Use Sample Meter
                </button>
                <span aria-hidden="true" className="text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptUrl(SAMPLE_SABZI_RECEIPT);
                    setReceiptName('sabzi_receipt_proof.jpg');
                  }}
                  className="text-slate-400 hover:text-emerald-400 transition-colors"
                >
                  Use Sample Receipt
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {receiptUrl ? (
              <div className="flex items-center gap-4 p-3 rounded-lg bg-[#0B0F17] border border-slate-800">
                <img
                  src={receiptUrl}
                  alt="Attached receipt or meter proof"
                  referrerPolicy="no-referrer"
                  className="w-24 h-18 object-cover rounded-md border border-slate-700 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-200 truncate">
                    {receiptName || 'Attached proof image'}
                  </p>
                  <p className="text-xs text-emerald-400 mt-0.5">
                    Ready to attach to expense record
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptUrl(undefined);
                    setReceiptName(undefined);
                  }}
                  aria-label="Remove attached receipt"
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-md transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-2 py-5 px-4 rounded-lg border border-dashed border-slate-700 bg-[#0B0F17] hover:border-emerald-500/50 hover:bg-[#0F1522] transition-colors text-center"
              >
                <div className="w-9 h-9 rounded-lg bg-slate-800/80 flex items-center justify-center text-slate-300">
                  <ImagePlus className="w-4 h-4" />
                </div>
                <div className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Click to attach IESCO meter photo or grocery receipt</span>
                </div>
                <span className="text-[11px] text-slate-500">
                  PNG, JPG supported · Stored locally with your flat ledger
                </span>
              </button>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="exp-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <input
              id="exp-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Paid via JazzCash, meter reading 6225 kWh"
              className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
