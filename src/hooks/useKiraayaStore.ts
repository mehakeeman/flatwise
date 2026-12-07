import { useCallback, useEffect, useMemo, useState } from 'react';
import { createInitialDemoStore, PRESET_JOINABLE_FLATS } from '../data/demoData';
import { Expense, FlatGroup, KiraayaStore, Roommate, Settlement, UtilityLog } from '../types';
import { generateJoinCode, getInitials } from '../utils/formatters';

const STORAGE_KEY = 'kiraayamate_store_v1';

function loadStore(): KiraayaStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDemoStore();
    const parsed = JSON.parse(raw) as KiraayaStore;
    if (!parsed || !Array.isArray(parsed.flats) || parsed.flats.length === 0) {
      return createInitialDemoStore();
    }
    return parsed;
  } catch {
    return createInitialDemoStore();
  }
}

export function useKiraayaStore() {
  const [store, setStore] = useState<KiraayaStore>(() => loadStore());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota issues gracefully
    }
  }, [store]);

  const activeFlat = useMemo(() => {
    return store.flats.find((f) => f.id === store.activeFlatId) ?? store.flats[0];
  }, [store.flats, store.activeFlatId]);

  const activeExpenses = useMemo(() => {
    return store.expenses
      .filter((e) => e.flatId === activeFlat.id)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [store.expenses, activeFlat.id]);

  const activeSettlements = useMemo(() => {
    return store.settlements
      .filter((s) => s.flatId === activeFlat.id)
      .slice()
      .sort((a, b) => b.settledAt.localeCompare(a.settledAt));
  }, [store.settlements, activeFlat.id]);

  const activeUtilityLogs = useMemo(() => {
    return store.utilityLogs
      .filter((u) => u.flatId === activeFlat.id)
      .slice()
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [store.utilityLogs, activeFlat.id]);

  const setActiveFlatId = useCallback((flatId: string) => {
    setStore((prev) => ({ ...prev, activeFlatId: flatId }));
  }, []);

  const setActiveMemberId = useCallback((memberId: string) => {
    setStore((prev) => ({
      ...prev,
      flats: prev.flats.map((f) =>
        f.id === prev.activeFlatId ? { ...f, activeMemberId: memberId } : f
      ),
    }));
  }, []);

  const addExpense = useCallback((expenseData: Omit<Expense, 'id' | 'flatId' | 'createdAt'>) => {
    setStore((prev) => {
      const newExpense: Expense = {
        ...expenseData,
        id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        flatId: prev.activeFlatId,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        expenses: [newExpense, ...prev.expenses],
      };
    });
  }, []);

  const deleteExpense = useCallback((expenseId: string) => {
    setStore((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
  }, []);

  const recordSettlement = useCallback(
    (fromId: string, toId: string, amount: number, note?: string) => {
      setStore((prev) => {
        const settlement: Settlement = {
          id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          flatId: prev.activeFlatId,
          fromId,
          toId,
          amount: Math.round(amount),
          settledAt: new Date().toISOString(),
          note: note ?? 'Settled via KiraayaMate Ledger',
        };
        return {
          ...prev,
          settlements: [settlement, ...prev.settlements],
        };
      });
    },
    []
  );

  const removeSettlement = useCallback((settlementId: string) => {
    setStore((prev) => ({
      ...prev,
      settlements: prev.settlements.filter((s) => s.id !== settlementId),
    }));
  }, []);

  const addUtilityLog = useCallback((logData: Omit<UtilityLog, 'id' | 'flatId'>) => {
    setStore((prev) => {
      const newLog: UtilityLog = {
        ...logData,
        id: `util_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        flatId: prev.activeFlatId,
      };
      return {
        ...prev,
        utilityLogs: [...prev.utilityLogs, newLog],
      };
    });
  }, []);

  const deleteUtilityLog = useCallback((logId: string) => {
    setStore((prev) => ({
      ...prev,
      utilityLogs: prev.utilityLogs.filter((u) => u.id !== logId),
    }));
  }, []);

  const createFlatGroup = useCallback(
    (payload: {
      name: string;
      sectorCity: string;
      monthlyRent: number;
      memberNames: string[];
    }) => {
      const cleanNames = payload.memberNames
        .map((n) => n.trim())
        .filter((n) => n.length > 0);
      const finalNames = cleanNames.length > 0 ? cleanNames : ['You'];

      const flatId = `flat_${Date.now()}`;
      const members: Roommate[] = finalNames.map((name, idx) => ({
        id: `mem_${Date.now()}_${idx}`,
        name,
        role: idx === 0 ? 'Flat Coordinator' : 'Roommate',
        initials: getInitials(name),
      }));

      const newFlat: FlatGroup = {
        id: flatId,
        name: payload.name.trim(),
        sectorCity: payload.sectorCity.trim() || 'Islamabad',
        joinCode: generateJoinCode(payload.sectorCity),
        monthlyRent: payload.monthlyRent || 0,
        createdAt: new Date().toISOString(),
        members,
        activeMemberId: members[0].id,
      };

      setStore((prev) => ({
        ...prev,
        flats: [...prev.flats, newFlat],
        activeFlatId: flatId,
      }));

      return newFlat;
    },
    []
  );

  const joinFlatByCode = useCallback(
    (rawCode: string, yourName: string): { success: boolean; message: string; flat?: FlatGroup } => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return { success: false, message: 'Please enter a 6-character flat invite code.' };
      }

      // Check existing flats in store first
      const existing = store.flats.find((f) => f.joinCode.toUpperCase() === code);
      if (existing) {
        const trimmedName = yourName.trim();
        let targetMemberId = existing.activeMemberId;

        setStore((prev) => {
          const updatedFlats = prev.flats.map((f) => {
            if (f.id !== existing.id) return f;
            if (!trimmedName) return f;
            const match = f.members.find(
              (m) => m.name.toLowerCase() === trimmedName.toLowerCase()
            );
            if (match) {
              targetMemberId = match.id;
              return { ...f, activeMemberId: match.id };
            }
            const newMember: Roommate = {
              id: `mem_${Date.now()}`,
              name: trimmedName,
              role: 'Joined via Invite Code',
              initials: getInitials(trimmedName),
            };
            targetMemberId = newMember.id;
            return {
              ...f,
              members: [...f.members, newMember],
              activeMemberId: newMember.id,
            };
          });

          return {
            ...prev,
            flats: updatedFlats,
            activeFlatId: existing.id,
          };
        });

        return {
          success: true,
          message: `Switched to ${existing.name}`,
          flat: { ...existing, activeMemberId: targetMemberId },
        };
      }

      // Check preset joinable directory (e.g. LHR-812, KHI-204)
      const preset = PRESET_JOINABLE_FLATS.find((f) => f.joinCode.toUpperCase() === code);
      if (preset) {
        const trimmedName = yourName.trim();
        const extraMember: Roommate | null =
          trimmedName &&
          !preset.members.some((m) => m.name.toLowerCase() === trimmedName.toLowerCase())
            ? {
                id: `mem_${Date.now()}`,
                name: trimmedName,
                role: 'Joined via Invite Code',
                initials: getInitials(trimmedName),
              }
            : null;

        const newFlat: FlatGroup = {
          ...preset,
          members: extraMember ? [...preset.members, extraMember] : preset.members,
          activeMemberId: extraMember ? extraMember.id : preset.activeMemberId,
        };

        setStore((prev) => ({
          ...prev,
          flats: [...prev.flats, newFlat],
          activeFlatId: newFlat.id,
        }));

        return {
          success: true,
          message: `Joined ${newFlat.name} (${newFlat.joinCode})`,
          flat: newFlat,
        };
      }

      return {
        success: false,
        message: `No flat found for code "${code}". Try ISB-409, LHR-812, or KHI-204, or create a new flat.`,
      };
    },
    [store.flats]
  );

  const updateFlatDetails = useCallback(
    (updates: Partial<Pick<FlatGroup, 'name' | 'sectorCity' | 'monthlyRent' | 'joinCode'>>) => {
      setStore((prev) => ({
        ...prev,
        flats: prev.flats.map((f) => (f.id === prev.activeFlatId ? { ...f, ...updates } : f)),
      }));
    },
    []
  );

  const addRoommate = useCallback((name: string, role: string, phone?: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setStore((prev) => ({
      ...prev,
      flats: prev.flats.map((f) => {
        if (f.id !== prev.activeFlatId) return f;
        const newMember: Roommate = {
          id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: trimmed,
          role: role.trim() || 'Roommate',
          initials: getInitials(trimmed),
          phone: phone?.trim() || undefined,
        };
        return {
          ...f,
          members: [...f.members, newMember],
        };
      }),
    }));
  }, []);

  const removeRoommate = useCallback((memberId: string) => {
    setStore((prev) => ({
      ...prev,
      flats: prev.flats.map((f) => {
        if (f.id !== prev.activeFlatId) return f;
        if (f.members.length <= 1) return f;
        const remaining = f.members.filter((m) => m.id !== memberId);
        return {
          ...f,
          members: remaining,
          activeMemberId:
            f.activeMemberId === memberId ? remaining[0].id : f.activeMemberId,
        };
      }),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoStore();
    setStore(fresh);
  }, []);

  const deleteFlatGroup = useCallback((flatId: string) => {
    setStore((prev) => {
      if (prev.flats.length <= 1) return prev;
      const remainingFlats = prev.flats.filter((f) => f.id !== flatId);
      const nextActiveId =
        prev.activeFlatId === flatId ? remainingFlats[0].id : prev.activeFlatId;
      return {
        ...prev,
        flats: remainingFlats,
        activeFlatId: nextActiveId,
        expenses: prev.expenses.filter((e) => e.flatId !== flatId),
        settlements: prev.settlements.filter((s) => s.flatId !== flatId),
        utilityLogs: prev.utilityLogs.filter((u) => u.flatId !== flatId),
      };
    });
  }, []);

  const removeDemoData = useCallback(() => {
    setStore((prev) => {
      const demoFlatIds = new Set([
        'flat_isb_409',
        ...PRESET_JOINABLE_FLATS.map((f) => f.id),
      ]);

      const customFlats = prev.flats.filter((f) => !demoFlatIds.has(f.id));

      if (customFlats.length > 0) {
        const nextActiveId = demoFlatIds.has(prev.activeFlatId)
          ? customFlats[0].id
          : prev.activeFlatId;
        return {
          ...prev,
          flats: customFlats,
          activeFlatId: nextActiveId,
          expenses: prev.expenses.filter((e) => !demoFlatIds.has(e.flatId)),
          settlements: prev.settlements.filter((s) => !demoFlatIds.has(s.flatId)),
          utilityLogs: prev.utilityLogs.filter((u) => !demoFlatIds.has(u.flatId)),
        };
      }

      const cleanFlatId = `flat_clean_${Date.now()}`;
      const cleanMemberId = `mem_you_${Date.now()}`;
      const cleanFlat: FlatGroup = {
        id: cleanFlatId,
        name: 'My Flat',
        sectorCity: 'Islamabad',
        joinCode: generateJoinCode('PKR'),
        monthlyRent: 0,
        createdAt: new Date().toISOString(),
        activeMemberId: cleanMemberId,
        members: [
          {
            id: cleanMemberId,
            name: 'You',
            role: 'Flat Coordinator',
            initials: 'YO',
          },
        ],
      };

      return {
        flats: [cleanFlat],
        activeFlatId: cleanFlatId,
        expenses: [],
        settlements: [],
        utilityLogs: [],
      };
    });
  }, []);

  return {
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
  };
}
