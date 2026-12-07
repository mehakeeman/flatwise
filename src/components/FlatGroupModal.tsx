import React, { useState } from 'react';
import { Building2, KeyRound, X } from 'lucide-react';
import { FlatGroup } from '../types';

interface FlatGroupModalProps {
  isOpen: boolean;
  initialMode: 'create' | 'join';
  onClose: () => void;
  onCreateFlat: (payload: {
    name: string;
    sectorCity: string;
    monthlyRent: number;
    memberNames: string[];
  }) => FlatGroup;
  onJoinFlat: (
    code: string,
    yourName: string
  ) => { success: boolean; message: string; flat?: FlatGroup };
}

export const FlatGroupModal: React.FC<FlatGroupModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onCreateFlat,
  onJoinFlat,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>(initialMode);
  const [flatName, setFlatName] = useState('');
  const [sectorCity, setSectorCity] = useState('Islamabad');
  const [monthlyRent, setMonthlyRent] = useState('55000');
  const [roommatesInput, setRoommatesInput] = useState('Zain, Usman, Saad');

  const [joinCode, setJoinCode] = useState('');
  const [yourName, setYourName] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flatName.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a flat or hostel room name.' });
      return;
    }
    const memberNames = roommatesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onCreateFlat({
      name: flatName.trim(),
      sectorCity: sectorCity.trim() || 'Islamabad',
      monthlyRent: Number(monthlyRent) || 0,
      memberNames,
    });
    setFlatName('');
    setFeedback(null);
    onClose();
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onJoinFlat(joinCode, yourName);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    setJoinCode('');
    setYourName('');
    setFeedback(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flat-modal-title"
    >
      <div className="w-full max-w-lg bg-[#111824] border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 id="flat-modal-title" className="text-lg font-display font-semibold text-slate-100">
            Flat & Hostel Groups
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-md transition-colors ${
                mode === 'create'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Create New Flat
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-medium rounded-md transition-colors ${
                mode === 'join'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Join via Code
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-6 mt-4 px-3.5 py-2.5 rounded-lg text-xs ${
              feedback.type === 'error'
                ? 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {mode === 'create' ? (
          <form onSubmit={handleCreate} className="p-6 space-y-4">
            <div>
              <label htmlFor="flat-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Flat / Hostel Name
              </label>
              <input
                id="flat-name"
                type="text"
                value={flatName}
                onChange={(e) => setFlatName(e.target.value)}
                placeholder="e.g., F-10 Markaz Apartment #2A"
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="flat-city" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Sector / City
                </label>
                <input
                  id="flat-city"
                  type="text"
                  value={sectorCity}
                  onChange={(e) => setSectorCity(e.target.value)}
                  placeholder="Islamabad"
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="flat-rent" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Monthly Rent (PKR)
                </label>
                <input
                  id="flat-rent"
                  type="number"
                  min="0"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="flat-members" className="block text-xs font-medium text-slate-300 mb-1.5">
                Roommates (comma separated)
              </label>
              <input
                id="flat-members"
                type="text"
                value={roommatesInput}
                onChange={(e) => setRoommatesInput(e.target.value)}
                placeholder="Zain, Hamza, Ali, Bilal"
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Create Flat & Generate Code
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="p-6 space-y-4">
            <div>
              <label htmlFor="join-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                6-Character Invite Join Code
              </label>
              <input
                id="join-code"
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g., ISB-409 or LHR-812"
                maxLength={7}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-400 mt-1.5">
                Available sample codes: <span className="font-mono text-slate-300">ISB-409</span>,{' '}
                <span className="font-mono text-slate-300">LHR-812</span>,{' '}
                <span className="font-mono text-slate-300">KHI-204</span>
              </p>
            </div>

            <div>
              <label htmlFor="join-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Your Name (Optional — adds you if not listed)
              </label>
              <input
                id="join-name"
                type="text"
                value={yourName}
                onChange={(e) => setYourName(e.target.value)}
                placeholder="e.g., Talha"
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Join Flat Group
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
