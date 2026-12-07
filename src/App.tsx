/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AddExpenseModal } from './components/AddExpenseModal';
import { DashboardView } from './components/DashboardView';
import { DebtSimplifierView } from './components/DebtSimplifierView';
import { ExpensesView } from './components/ExpensesView';
import { FlatGroupModal } from './components/FlatGroupModal';
import { FlatSettingsView } from './components/FlatSettingsView';
import { ReceiptPreviewModal } from './components/ReceiptPreviewModal';
import { Sidebar } from './components/Sidebar';
import { UtilityArchiveView } from './components/UtilityArchiveView';
import { useKiraayaStore } from './hooks/useKiraayaStore';
import { Expense, NavigationTab, UtilityLog } from './types';
import { simplifyFlatDebts } from './utils/debtSimplifier';
import { formatPKR } from './utils/formatters';

const TAB_TITLES: Record<NavigationTab, string> = {
  dashboard: 'Dashboard',
  expenses: 'Expenses & Splits',
  'debt-simplifier': 'Debt Simplifier',
  'utility-archive': 'Utility Archive',
  'flat-settings': 'Flat Settings',
};

interface ReceiptModalState {
  imageUrl: string;
  title: string;
  subtitle?: string;
  amount?: number;
  date?: string;
  notes?: string;
}

export default function App() {
  const {
    store,
    activeFlat,
    activeExpenses,
    activeSettlements,
    activeUtilityLogs,
    setActiveFlatId,
    setActiveMemberId,
    addExpense,
    deleteExpense,
    recordSettlement,
    removeSettlement,
    addUtilityLog,
    deleteUtilityLog,
    createFlatGroup,
    joinFlatByCode,
    updateFlatDetails,
    addRoommate,
    removeRoommate,
    resetDemoData,
    deleteFlatGroup,
    removeDemoData,
  } = useKiraayaStore();

  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [flatModalState, setFlatModalState] = useState<{
    open: boolean;
    mode: 'create' | 'join';
  }>({ open: false, mode: 'create' });
  const [receiptPreview, setReceiptPreview] = useState<ReceiptModalState | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const debtSummary = useMemo(
    () => simplifyFlatDebts(activeFlat.members, activeExpenses, activeSettlements),
    [activeFlat.members, activeExpenses, activeSettlements]
  );

  const handleSettleTransaction = (fromId: string, toId: string, amount: number) => {
    const fromName = activeFlat.members.find((m) => m.id === fromId)?.name ?? 'Roommate';
    const toName = activeFlat.members.find((m) => m.id === toId)?.name ?? 'Roommate';
    recordSettlement(fromId, toId, amount);
    showToast(`Settled ${formatPKR(amount)} from ${fromName} to ${toName}`);
  };

  const handlePreviewExpenseReceipt = (exp: Expense) => {
    if (!exp.receiptUrl) return;
    const payerName = activeFlat.members.find((m) => m.id === exp.paidById)?.name;
    setReceiptPreview({
      imageUrl: exp.receiptUrl,
      title: exp.title,
      subtitle: payerName ? `Paid by ${payerName}` : undefined,
      amount: exp.totalAmount,
      date: exp.date,
      notes: exp.notes,
    });
  };

  const handlePreviewUtilityProof = (log: UtilityLog) => {
    if (!log.proofUrl) return;
    setReceiptPreview({
      imageUrl: log.proofUrl,
      title: `${log.provider} ${log.type} Meter Proof`,
      subtitle: `${log.monthLabel} · ${log.unitsConsumed} ${log.unitLabel}`,
      amount: log.billAmount,
      notes: log.notes,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeFlat={activeFlat}
        allFlats={store.flats}
        onSwitchFlat={setActiveFlatId}
        onSwitchMember={setActiveMemberId}
        onOpenFlatModal={(mode) => setFlatModalState({ open: true, mode })}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#0B0F17]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-slate-100 rounded-lg hover:bg-slate-800/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <span className="hidden sm:inline text-slate-400 truncate max-w-[220px]">
                {activeFlat.name}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-600">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-100 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddExpenseOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              flat={activeFlat}
              expenses={activeExpenses}
              settlements={activeSettlements}
              utilityLogs={activeUtilityLogs}
              debtSummary={debtSummary}
              onNavigate={setActiveTab}
              onOpenAddExpense={() => setAddExpenseOpen(true)}
              onSettleTransaction={handleSettleTransaction}
              onPreviewReceipt={handlePreviewExpenseReceipt}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              expenses={activeExpenses}
              members={activeFlat.members}
              onOpenAddExpense={() => setAddExpenseOpen(true)}
              onDeleteExpense={(id) => {
                deleteExpense(id);
                showToast('Expense removed from flat ledger');
              }}
              onPreviewReceipt={handlePreviewExpenseReceipt}
            />
          )}

          {activeTab === 'debt-simplifier' && (
            <DebtSimplifierView
              flat={activeFlat}
              debtSummary={debtSummary}
              settlements={activeSettlements}
              onSettleTransaction={handleSettleTransaction}
              onRemoveSettlement={(id) => {
                removeSettlement(id);
                showToast('Settlement reverted');
              }}
            />
          )}

          {activeTab === 'utility-archive' && (
            <UtilityArchiveView
              utilityLogs={activeUtilityLogs}
              memberCount={activeFlat.members.length}
              onAddUtilityLog={(log) => {
                addUtilityLog(log);
                showToast(`Logged ${log.provider} bill for ${log.monthLabel}`);
              }}
              onDeleteUtilityLog={(id) => {
                deleteUtilityLog(id);
                showToast('Utility log removed');
              }}
              onPreviewProof={handlePreviewUtilityProof}
            />
          )}

          {activeTab === 'flat-settings' && (
            <FlatSettingsView
              key={activeFlat.id}
              activeFlat={activeFlat}
              allFlats={store.flats}
              onUpdateFlat={(updates) => {
                updateFlatDetails(updates);
                showToast('Flat details updated');
              }}
              onAddRoommate={(name, role, phone) => {
                addRoommate(name, role, phone);
                showToast(`Added ${name} to ${activeFlat.name}`);
              }}
              onRemoveRoommate={(id) => {
                removeRoommate(id);
                showToast('Roommate removed');
              }}
              onSwitchFlat={setActiveFlatId}
              onOpenFlatModal={(mode) => setFlatModalState({ open: true, mode })}
              onResetDemoData={() => {
                resetDemoData();
                showToast('Restored G-11 Sector Flat #4B demo data');
              }}
              onRemoveDemoData={() => {
                removeDemoData();
                showToast('Demo data removed — ready for your flat');
              }}
              onDeleteFlat={(flatId) => {
                deleteFlatGroup(flatId);
                showToast('Flat group removed');
              }}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <AddExpenseModal
        key={`add_exp_${activeFlat.id}_${activeFlat.members.length}_${addExpenseOpen}`}
        isOpen={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        members={activeFlat.members}
        defaultPaidById={activeFlat.activeMemberId}
        onSaveExpense={(exp) => {
          addExpense(exp);
          showToast(`Logged "${exp.title}" (${formatPKR(exp.totalAmount)})`);
        }}
      />

      <FlatGroupModal
        key={`flat_modal_${flatModalState.mode}_${flatModalState.open}`}
        isOpen={flatModalState.open}
        initialMode={flatModalState.mode}
        onClose={() => setFlatModalState((s) => ({ ...s, open: false }))}
        onCreateFlat={(payload) => {
          const created = createFlatGroup(payload);
          showToast(`Created ${created.name} (Code: ${created.joinCode})`);
          return created;
        }}
        onJoinFlat={(code, name) => {
          const res = joinFlatByCode(code, name);
          if (res.success) showToast(res.message);
          return res;
        }}
      />

      <ReceiptPreviewModal
        imageUrl={receiptPreview?.imageUrl ?? null}
        title={receiptPreview?.title ?? ''}
        subtitle={receiptPreview?.subtitle}
        amount={receiptPreview?.amount}
        date={receiptPreview?.date}
        notes={receiptPreview?.notes}
        onClose={() => setReceiptPreview(null)}
      />

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#162032] border border-emerald-500/40 text-xs font-medium text-emerald-300 shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
