import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  Copy,
  Flame,
  LayoutDashboard,
  Plus,
  ReceiptText,
  Settings,
  X,
} from 'lucide-react';
import { FlatGroup, NavigationTab } from '../types';
import { Avatar } from './Avatar';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  activeFlat: FlatGroup;
  allFlats: FlatGroup[];
  onSwitchFlat: (flatId: string) => void;
  onSwitchMember: (memberId: string) => void;
  onOpenFlatModal: (initialMode: 'create' | 'join') => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses & Splits', icon: ReceiptText },
  { id: 'debt-simplifier', label: 'Debt Simplifier', icon: ArrowLeftRight },
  { id: 'utility-archive', label: 'Utility Archive', icon: Flame },
  { id: 'flat-settings', label: 'Flat Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  activeFlat,
  allFlats,
  onSwitchFlat,
  onSwitchMember,
  onOpenFlatModal,
  mobileOpen,
  onCloseMobile,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeFlat.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const activeMember =
    activeFlat.members.find((m) => m.id === activeFlat.activeMemberId) ??
    activeFlat.members[0];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0E131D] border-r border-slate-800/80 w-[264px] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
        >
          <span className="w-7 h-7 rounded-md bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-display font-bold text-sm">
            K
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-100 whitespace-nowrap">
            KiraayaMate
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 text-slate-400 hover:text-slate-100 rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Flat Summary & Invite Code */}
      <div className="px-4 py-4 border-b border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">Active Flat</span>
          <button
            type="button"
            onClick={() => {
              onOpenFlatModal('create');
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New / Join
          </button>
        </div>

        {allFlats.length > 1 ? (
          <div className="relative">
            <select
              aria-label="Switch flat group"
              value={activeFlat.id}
              onChange={(e) => onSwitchFlat(e.target.value)}
              className="w-full bg-[#151C2B] border border-slate-800 rounded-lg px-3 py-2 text-sm font-display font-semibold text-slate-100 focus:outline-none focus:border-emerald-500/60 truncate"
            >
              {allFlats.map((flat) => (
                <option key={flat.id} value={flat.id}>
                  {flat.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-start gap-2.5">
            <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-display font-semibold text-slate-100 truncate">
                {activeFlat.name}
              </p>
              <p className="text-xs text-slate-400 truncate">{activeFlat.sectorCity}</p>
            </div>
          </div>
        )}

        {/* Member Avatar Stack & Copyable 6-Char Invite Code */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex -space-x-2 overflow-hidden">
            {activeFlat.members.slice(0, 5).map((member) => (
              <Avatar
                key={member.id}
                member={member}
                size="xs"
                className="ring-2 ring-[#0E131D]"
              />
            ))}
            {activeFlat.members.length > 5 && (
              <span className="w-6 h-6 rounded-full bg-slate-800 ring-2 ring-[#0E131D] text-[10px] font-mono text-slate-300 flex items-center justify-center">
                +{activeFlat.members.length - 5}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy flat invite code"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#151C2B] border border-slate-800 hover:border-slate-700 text-xs font-mono text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{activeFlat.joinCode}</span>
            {copiedCode ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Primary Sidebar" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Roommate Perspective Switcher */}
      <div className="px-4 py-4 border-t border-slate-800/80 space-y-2 shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Viewing ledger as</span>
          <span className="font-mono text-slate-500">{activeFlat.members.length} members</span>
        </div>
        <div className="flex items-center gap-2.5">
          {activeMember && <Avatar member={activeMember} size="sm" />}
          <select
            aria-label="Select active roommate view"
            value={activeFlat.activeMemberId}
            onChange={(e) => onSwitchMember(e.target.value)}
            className="flex-1 min-w-0 bg-[#151C2B] border border-slate-800 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-100 focus:outline-none focus:border-emerald-500/60"
          >
            {activeFlat.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
