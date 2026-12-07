export type ExpenseCategory =
  | 'Rent'
  | 'Electricity (IESCO/WAPDA)'
  | 'Gas'
  | 'Internet'
  | 'Maid/Cleaning'
  | 'Daily Sabzi/Grocery';

export type SplitMethod = 'equal' | 'exact' | 'percentage';

export type NavigationTab =
  | 'dashboard'
  | 'expenses'
  | 'debt-simplifier'
  | 'utility-archive'
  | 'flat-settings';

export interface Roommate {
  id: string;
  name: string;
  role: string;
  avatarUrl?: string;
  initials: string;
  phone?: string;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
}

export interface Expense {
  id: string;
  flatId: string;
  title: string;
  category: ExpenseCategory;
  totalAmount: number;
  paidById: string;
  date: string; // YYYY-MM-DD
  splitMethod: SplitMethod;
  splits: ExpenseSplit[];
  receiptUrl?: string;
  receiptName?: string;
  notes?: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  flatId: string;
  fromId: string;
  toId: string;
  amount: number;
  settledAt: string;
  note?: string;
}

export type UtilityType = 'Electricity' | 'Gas';

export interface UtilityLog {
  id: string;
  flatId: string;
  month: string; // YYYY-MM
  monthLabel: string; // e.g., "Nov 2026"
  type: UtilityType;
  provider: string; // e.g., "IESCO" | "SNGPL"
  unitsConsumed: number; // kWh for Electricity, hm3/units for Gas
  unitLabel: string; // "kWh" | "hm³"
  billAmount: number;
  meterReadingStart?: number;
  meterReadingEnd?: number;
  proofUrl?: string;
  notes?: string;
}

export interface FlatGroup {
  id: string;
  name: string;
  sectorCity: string;
  joinCode: string; // 6-char code e.g., ISB-409
  monthlyRent: number;
  createdAt: string;
  members: Roommate[];
  activeMemberId: string;
}

export interface KiraayaStore {
  flats: FlatGroup[];
  activeFlatId: string;
  expenses: Expense[];
  settlements: Settlement[];
  utilityLogs: UtilityLog[];
}
