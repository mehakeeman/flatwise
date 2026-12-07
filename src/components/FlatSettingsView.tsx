import React, { useState } from 'react';
import { Check, Copy, Plus, RefreshCw, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import { FlatGroup } from '../types';
import { formatPKR, generateJoinCode } from '../utils/formatters';
import { Avatar } from './Avatar';

interface FlatSettingsViewProps {
  activeFlat: FlatGroup;
  allFlats: FlatGroup[];
  onUpdateFlat: (
    updates: Partial<Pick<FlatGroup, 'name' | 'sectorCity' | 'monthlyRent' | 'joinCode'>>
  ) => void;
  onAddRoommate: (name: string, role: string, phone?: string) => void;
  onRemoveRoommate: (memberId: string) => void;
  onSwitchFlat: (flatId: string) => void;
  onOpenFlatModal: (mode: 'create' | 'join') => void;
  onResetDemoData: () => void;
  onRemoveDemoData: () => void;
  onDeleteFlat: (flatId: string) => void;
}

export const FlatSettingsView: React.FC<FlatSettingsViewProps> = ({
  activeFlat,
  allFlats,
  onUpdateFlat,
  onAddRoommate,
  onRemoveRoommate,
  onSwitchFlat,
  onOpenFlatModal,
  onResetDemoData,
  onRemoveDemoData,
  onDeleteFlat,
}) => {
  const [name, setName] = useState(activeFlat.name);
  const [sectorCity, setSectorCity] = useState(activeFlat.sectorCity);
  const [monthlyRent, setMonthlyRent] = useState(String(activeFlat.monthlyRent));
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [confirmAction, setConfirmAction] = useState<'reset' | 'remove-demo' | null>(null);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateFlat({
      name: name.trim() || activeFlat.name,
      sectorCity: sectorCity.trim() || activeFlat.sectorCity,
      monthlyRent: Math.max(0, Number(monthlyRent) || 0),
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeFlat.joinCode);
    } catch {
      // Clipboard fallback handled cleanly by visual confirmation
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    onAddRoommate(newMemberName, newMemberRole, newMemberPhone);
    setNewMemberName('');
    setNewMemberRole('');
    setNewMemberPhone('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Flat Details & Invite Code */}
        <section className="xl:col-span-6 bg-[#111824] border border-slate-800/90 rounded-xl p-6 space-y-5">
          <div className="pb-4 border-b border-slate-800/80">
            <h2 className="text-base font-display font-semibold text-slate-100">
              Flat Profile & Invite Code
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Share your 6-character code so roommates can join this flat group
            </p>
          </div>

          {/* Invite Code Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-[#0B0F17] border border-slate-800">
            <div>
              <p className="text-xs text-slate-400">Unique Invite Join Code</p>
              <p className="text-xl font-mono font-bold tracking-widest text-emerald-400 mt-0.5">
                {activeFlat.joinCode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Code
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateFlat({ joinCode: generateJoinCode(activeFlat.sectorCity) })
                }
                title="Generate new invite code"
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveDetails} className="space-y-4">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Flat / Hostel Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-city" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Sector & City
                </label>
                <input
                  id="settings-city"
                  type="text"
                  value={sectorCity}
                  onChange={(e) => setSectorCity(e.target.value)}
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="settings-rent" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Monthly Base Rent (PKR)
                </label>
                <input
                  id="settings-rent"
                  type="number"
                  min="0"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-emerald-400">
                {savedFlag ? 'Changes saved to local ledger' : ''}
              </span>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Save Flat Details
              </button>
            </div>
          </form>
        </section>

        {/* Right: Roommate Roster */}
        <section className="xl:col-span-6 bg-[#111824] border border-slate-800/90 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-100">
                Roommates ({activeFlat.members.length})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Add or manage flatmates included in expense splits
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800/70">
            {activeFlat.members.map((member) => (
              <div key={member.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar member={member} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {member.role}
                      {member.phone ? ` · ${member.phone}` : ''}
                    </p>
                  </div>
                </div>

                {activeFlat.members.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveRoommate(member.id)}
                    aria-label={`Remove ${member.name}`}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddMember} className="pt-4 border-t border-slate-800/80 space-y-3">
            <p className="text-xs font-medium text-slate-300">Add Roommate</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Name (e.g., Usman)"
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value)}
                placeholder="Uni / Role"
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={newMemberPhone}
                onChange={(e) => setNewMemberPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
              Add to Flat
            </button>
          </form>
        </section>
      </div>

      {/* Your Flats Switcher & Demo Reset */}
      <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              All Flat & Hostel Groups
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Switch between flats, create a new group, or join via invite code
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenFlatModal('join')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0B0F17] border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors"
            >
              Join via Code
            </button>
            <button
              type="button"
              onClick={() => onOpenFlatModal('create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Flat
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {allFlats.map((flat) => {
            const isCurrent = flat.id === activeFlat.id;
            return (
              <div
                key={flat.id}
                className={`relative p-4 rounded-xl border transition-colors ${
                  isCurrent
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSwitchFlat(flat.id)}
                  className="w-full text-left focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-2 pr-6">
                    <span className="text-sm font-display font-semibold text-slate-100 truncate">
                      {flat.name}
                    </span>
                    <span className="text-xs font-mono text-emerald-400 shrink-0">
                      {flat.joinCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 truncate">
                    {flat.sectorCity} · {flat.members.length} members
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-300 mt-2">
                    Rent: {formatPKR(flat.monthlyRent)} / mo
                  </p>
                </button>
                {allFlats.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteFlat(flat.id)}
                    aria-label={`Delete ${flat.name}`}
                    title={`Delete ${flat.name}`}
                    className="absolute top-3.5 right-3 p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Demo Data Controls */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            All changes are automatically persisted in browser localStorage.
          </p>
          {confirmAction === 'remove-demo' ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-rose-300">
                Remove sample flat & demo entries?
              </span>
              <button
                type="button"
                onClick={() => {
                  onRemoveDemoData();
                  setConfirmAction(null);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white"
              >
                Confirm Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          ) : confirmAction === 'reset' ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-amber-300">Restore original G-11 demo?</span>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmAction(null);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction('remove-demo')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:text-rose-200 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Demo Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction('reset')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Demo Data
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
