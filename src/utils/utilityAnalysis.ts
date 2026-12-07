import { UtilityLog, UtilityType } from '../types';

export interface AnalyzedUtilityLog extends UtilityLog {
  costPerUnit: number;
  isSpike: boolean;
  percentVsAvg: number;
  momDeltaPercent: number | null;
}

export interface UtilitySummary {
  type: UtilityType;
  logs: AnalyzedUtilityLog[];
  avgBillAmount: number;
  avgUnits: number;
  spikeCount: number;
  latestSpike: AnalyzedUtilityLog | null;
  highestLog: AnalyzedUtilityLog | null;
}

/**
 * Analyzes month-over-month utility consumption and bill costs,
 * flagging months exceeding 125% of the baseline average as consumption spikes.
 */
export function analyzeUtilities(
  allLogs: UtilityLog[],
  type: UtilityType,
  spikeThresholdRatio = 1.25
): UtilitySummary {
  const sorted = allLogs
    .filter((l) => l.type === type)
    .slice()
    .sort((a, b) => a.month.localeCompare(b.month));

  if (sorted.length === 0) {
    return {
      type,
      logs: [],
      avgBillAmount: 0,
      avgUnits: 0,
      spikeCount: 0,
      latestSpike: null,
      highestLog: null,
    };
  }

  const avgBillAmount =
    sorted.reduce((sum, item) => sum + item.billAmount, 0) / sorted.length;
  const avgUnits =
    sorted.reduce((sum, item) => sum + item.unitsConsumed, 0) / sorted.length;

  const analyzed: AnalyzedUtilityLog[] = sorted.map((log, index) => {
    const costPerUnit =
      log.unitsConsumed > 0 ? log.billAmount / log.unitsConsumed : 0;

    // Exclude extreme single outlier from baseline when >= 4 months exist for sharper detection
    const otherLogs = sorted.filter((_, idx) => idx !== index);
    const baselineBill =
      sorted.length >= 4
        ? otherLogs.reduce((s, l) => s + l.billAmount, 0) / otherLogs.length
        : avgBillAmount;
    const baselineUnits =
      sorted.length >= 4
        ? otherLogs.reduce((s, l) => s + l.unitsConsumed, 0) / otherLogs.length
        : avgUnits;

    const percentVsAvg =
      baselineBill > 0
        ? Math.round(((log.billAmount - baselineBill) / baselineBill) * 100)
        : 0;

    const prev = index > 0 ? sorted[index - 1] : null;
    const momDeltaPercent =
      prev && prev.billAmount > 0
        ? Math.round(((log.billAmount - prev.billAmount) / prev.billAmount) * 100)
        : null;

    const isSpike =
      sorted.length >= 2 &&
      (log.billAmount >= baselineBill * spikeThresholdRatio ||
        log.unitsConsumed >= baselineUnits * spikeThresholdRatio);

    return {
      ...log,
      costPerUnit,
      isSpike,
      percentVsAvg,
      momDeltaPercent,
    };
  });

  const spikes = analyzed.filter((l) => l.isSpike);
  const highestLog = analyzed.reduce(
    (max, item) => (item.billAmount > max.billAmount ? item : max),
    analyzed[0]
  );

  return {
    type,
    logs: analyzed,
    avgBillAmount: Math.round(avgBillAmount),
    avgUnits: Math.round(avgUnits),
    spikeCount: spikes.length,
    latestSpike: spikes.length > 0 ? spikes[spikes.length - 1] : null,
    highestLog,
  };
}
