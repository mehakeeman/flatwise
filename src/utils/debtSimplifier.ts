import { Expense, Roommate, Settlement } from '../types';

export interface MemberBalance {
  memberId: string;
  member: Roommate;
  totalPaid: number;
  totalShare: number;
  settledOut: number;
  settledIn: number;
  netBalance: number; // positive = owed to this member; negative = member owes
}

export interface SimplifiedTransaction {
  id: string;
  fromId: string;
  toId: string;
  fromMember: Roommate;
  toMember: Roommate;
  amount: number;
}

export interface DebtSimplificationResult {
  balances: MemberBalance[];
  transactions: SimplifiedTransaction[];
  rawPairwiseCount: number;
  totalFlatSpend: number;
  totalPendingCashFlow: number;
}

/**
 * Minimum-cash-flow debt simplification engine.
 * Calculates net balances per roommate across all expenses and recorded settlements,
 * then outputs the minimum number of transfers required to settle all debts.
 */
export function simplifyFlatDebts(
  members: Roommate[],
  expenses: Expense[],
  settlements: Settlement[]
): DebtSimplificationResult {
  const paidMap = new Map<string, number>();
  const shareMap = new Map<string, number>();
  const settledOutMap = new Map<string, number>();
  const settledInMap = new Map<string, number>();
  const rawPairDebts = new Map<string, number>();

  members.forEach((m) => {
    paidMap.set(m.id, 0);
    shareMap.set(m.id, 0);
    settledOutMap.set(m.id, 0);
    settledInMap.set(m.id, 0);
  });

  let totalFlatSpend = 0;

  for (const exp of expenses) {
    totalFlatSpend += exp.totalAmount;
    paidMap.set(exp.paidById, (paidMap.get(exp.paidById) ?? 0) + exp.totalAmount);

    for (const split of exp.splits) {
      shareMap.set(split.memberId, (shareMap.get(split.memberId) ?? 0) + split.amount);
      if (split.memberId !== exp.paidById && split.amount > 0) {
        const pairKey = `${split.memberId}->${exp.paidById}`;
        rawPairDebts.set(pairKey, (rawPairDebts.get(pairKey) ?? 0) + split.amount);
      }
    }
  }

  for (const s of settlements) {
    settledOutMap.set(s.fromId, (settledOutMap.get(s.fromId) ?? 0) + s.amount);
    settledInMap.set(s.toId, (settledInMap.get(s.toId) ?? 0) + s.amount);
  }

  const balances: MemberBalance[] = members.map((member) => {
    const totalPaid = Math.round(paidMap.get(member.id) ?? 0);
    const totalShare = Math.round(shareMap.get(member.id) ?? 0);
    const settledOut = Math.round(settledOutMap.get(member.id) ?? 0);
    const settledIn = Math.round(settledInMap.get(member.id) ?? 0);

    const netBalance = Math.round(totalPaid - totalShare + settledOut - settledIn);

    return {
      memberId: member.id,
      member,
      totalPaid,
      totalShare,
      settledOut,
      settledIn,
      netBalance,
    };
  });

  let rawPairwiseCount = 0;
  const visitedPairs = new Set<string>();
  rawPairDebts.forEach((amt, key) => {
    const [a, b] = key.split('->');
    const canonical = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!visitedPairs.has(canonical) && amt > 1) {
      const reverseAmt = rawPairDebts.get(`${b}->${a}`) ?? 0;
      if (Math.abs(amt - reverseAmt) >= 1) {
        rawPairwiseCount++;
      }
      visitedPairs.add(canonical);
    }
  });

  const debtors = balances
    .filter((b) => b.netBalance < -1)
    .map((b) => ({ member: b.member, amount: Math.abs(b.netBalance) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.netBalance > 1)
    .map((b) => ({ member: b.member, amount: b.netBalance }))
    .sort((a, b) => b.amount - a.amount);

  const transactions: SimplifiedTransaction[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmount = Math.round(Math.min(debtor.amount, creditor.amount));

    if (transferAmount >= 1) {
      transactions.push({
        id: `tx_${debtor.member.id}_${creditor.member.id}`,
        fromId: debtor.member.id,
        toId: creditor.member.id,
        fromMember: debtor.member,
        toMember: creditor.member,
        amount: transferAmount,
      });
    }

    debtor.amount -= transferAmount;
    creditor.amount -= transferAmount;

    if (debtor.amount < 1) i++;
    if (creditor.amount < 1) j++;
  }

  const totalPendingCashFlow = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  return {
    balances,
    transactions,
    rawPairwiseCount: Math.max(rawPairwiseCount, transactions.length),
    totalFlatSpend,
    totalPendingCashFlow,
  };
}
