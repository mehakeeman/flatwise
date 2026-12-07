import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Flame,
  Plus,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { UtilityLog, UtilityType } from '../types';
import { formatPKR } from '../utils/formatters';
import { AnalyzedUtilityLog, analyzeUtilities } from '../utils/utilityAnalysis';

interface UtilityArchiveViewProps {
  utilityLogs: UtilityLog[];
  memberCount: number;
  onAddUtilityLog: (log: Omit<UtilityLog, 'id' | 'flatId'>) => void;
  onDeleteUtilityLog: (logId: string) => void;
  onPreviewProof: (log: UtilityLog) => void;
}

export const UtilityArchiveView: React.FC<UtilityArchiveViewProps> = ({
  utilityLogs,
  memberCount,
  onAddUtilityLog,
  onDeleteUtilityLog,
  onPreviewProof,
}) => {
  const [utilityType, setUtilityType] = useState<UtilityType>('Electricity');
  const [metricMode, setMetricMode] = useState<'cost' | 'units'>('cost');
  const [hoveredLogId, setHoveredLogId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add utility modal form state
  const [month, setMonth] = useState('2026-12');
  const [provider, setProvider] = useState('IESCO');
  const [unitsConsumed, setUnitsConsumed] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [meterStart, setMeterStart] = useState('');
  const [meterEnd, setMeterEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [proofUrl, setProofUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(
    () => analyzeUtilities(utilityLogs, utilityType),
    [utilityLogs, utilityType]
  );

  const activeHoverLog: AnalyzedUtilityLog | null = useMemo(() => {
    if (summary.logs.length === 0) return null;
    if (hoveredLogId) {
      const found = summary.logs.find((l) => l.id === hoveredLogId);
      if (found) return found;
    }
    return summary.logs[summary.logs.length - 1];
  }, [summary.logs, hoveredLogId]);

  const maxChartValue = useMemo(() => {
    if (summary.logs.length === 0) return 1;
    const vals = summary.logs.map((l) =>
      metricMode === 'cost' ? l.billAmount : l.unitsConsumed
    );
    return Math.max(1, ...vals) * 1.12;
  }, [summary.logs, metricMode]);

  const avgLinePercent = useMemo(() => {
    const avgVal = metricMode === 'cost' ? summary.avgBillAmount : summary.avgUnits;
    return Math.min(95, Math.round((avgVal / maxChartValue) * 100));
  }, [summary.avgBillAmount, summary.avgUnits, maxChartValue, metricMode]);

  const handleOpenAdd = () => {
    setProvider(utilityType === 'Electricity' ? 'IESCO' : 'SNGPL');
    setFormError(null);
    setIsAddOpen(true);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProofUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveUtility = (e: React.FormEvent) => {
    e.preventDefault();
    const units = Number(unitsConsumed);
    const bill = Number(billAmount);
    if (!month || !units || units <= 0 || !bill || bill <= 0) {
      setFormError('Please enter valid month, consumed units, and PKR bill amount.');
      return;
    }

    const [y, m] = month.split('-');
    const dateObj = new Date(Number(y), Number(m) - 1, 1);
    const monthLabel = dateObj.toLocaleDateString('en-PK', {
      month: 'short',
      year: 'numeric',
    });

    onAddUtilityLog({
      month,
      monthLabel,
      type: utilityType,
      provider: provider.trim() || (utilityType === 'Electricity' ? 'IESCO' : 'SNGPL'),
      unitsConsumed: Math.round(units),
      unitLabel: utilityType === 'Electricity' ? 'kWh' : 'hm³',
      billAmount: Math.round(bill),
      meterReadingStart: meterStart ? Number(meterStart) : undefined,
      meterReadingEnd: meterEnd ? Number(meterEnd) : undefined,
      proofUrl,
      notes: notes.trim() || undefined,
    });

    setUnitsConsumed('');
    setBillAmount('');
    setMeterStart('');
    setMeterEnd('');
    setNotes('');
    setProofUrl(undefined);
    setIsAddOpen(false);
  };

  const unitLabel = utilityType === 'Electricity' ? 'kWh' : 'hm³';

  return (
    <div className="space-y-6">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#111824] border border-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => {
              setUtilityType('Electricity');
              setHoveredLogId(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              utilityType === 'Electricity'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Electricity (IESCO / WAPDA)
          </button>
          <button
            type="button"
            onClick={() => {
              setUtilityType('Gas');
              setHoveredLogId(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              utilityType === 'Gas'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Gas (SNGPL / SSGC)
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#111824] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMetricMode('cost')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                metricMode === 'cost'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Bill (PKR)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('units')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                metricMode === 'units'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Units ({unitLabel})
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Monthly Bill
          </button>
        </div>
      </div>

      {/* Spike Detection Banner */}
      {summary.latestSpike && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-display font-semibold text-rose-200">
                Consumption Spike Detected in {summary.latestSpike.monthLabel}
              </p>
              <p className="text-xs text-rose-300/90 mt-0.5">
                {summary.latestSpike.provider} bill jumped to{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatPKR(summary.latestSpike.billAmount)}
                </span>{' '}
                ({summary.latestSpike.unitsConsumed} {unitLabel}) —{' '}
                <span className="font-mono tabular-nums font-semibold">
                  +{summary.latestSpike.percentVsAvg}%
                </span>{' '}
                above your baseline average. Extra impact:{' '}
                <span className="font-mono tabular-nums">
                  {formatPKR(
                    Math.round((summary.latestSpike.billAmount - summary.avgBillAmount) / Math.max(1, memberCount))
                  )}
                </span>{' '}
                per roommate.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-rose-300 shrink-0">
            {summary.spikeCount} {summary.spikeCount === 1 ? 'spike' : 'spikes'} flagged
          </span>
        </div>
      )}

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Monthly Average Bill</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
            {formatPKR(summary.avgBillAmount)}
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            Avg {summary.avgUnits} {unitLabel} / month
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Peak Month Recorded</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-rose-400">
            {summary.highestLog ? formatPKR(summary.highestLog.billAmount) : 'Rs. 0'}
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            {summary.highestLog
              ? `${summary.highestLog.monthLabel} · ${summary.highestLog.unitsConsumed} ${unitLabel}`
              : 'No logs yet'}
          </p>
        </div>

        <div className="bg-[#111824] border border-slate-800/90 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Per-Roommate Avg Share</p>
          <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-emerald-400">
            {formatPKR(Math.round(summary.avgBillAmount / Math.max(1, memberCount)))}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Split evenly across {memberCount} roommates
          </p>
        </div>
      </section>

      {/* Interactive Month-over-Month Bar Chart */}
      <section className="bg-[#111824] border border-slate-800/90 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              Month-over-Month {utilityType} Trend
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Coral bars indicate spikes exceeding 125% of your baseline monthly average
            </p>
          </div>

          {activeHoverLog && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300 bg-[#0B0F17] border border-slate-800 rounded-lg px-3.5 py-2">
              <span className="font-semibold text-slate-100">{activeHoverLog.monthLabel}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{formatPKR(activeHoverLog.billAmount)}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                {activeHoverLog.unitsConsumed} {unitLabel}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span
                className={
                  activeHoverLog.isSpike
                    ? 'text-rose-400'
                    : activeHoverLog.percentVsAvg <= 0
                    ? 'text-emerald-400'
                    : 'text-slate-300'
                }
              >
                {activeHoverLog.percentVsAvg >= 0
                  ? `+${activeHoverLog.percentVsAvg}% vs avg`
                  : `${activeHoverLog.percentVsAvg}% vs avg`}
              </span>
            </div>
          )}
        </div>

        {summary.logs.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No {utilityType.toLowerCase()} bills logged yet.
            </p>
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              Log First {utilityType} Bill
            </button>
          </div>
        ) : (
          <div className="relative pt-6 pb-2">
            {/* Chart Area */}
            <div className="relative h-64 flex items-end gap-3 sm:gap-6 px-2 border-b border-slate-800">
              {/* Baseline Average Dashed Line */}
              <div
                className="absolute left-0 right-0 border-t border-dashed border-slate-600/80 pointer-events-none z-10 flex justify-end"
                style={{ bottom: `${avgLinePercent}%` }}
              >
                <span className=" -translate-y-5 text-[10px] font-mono tabular-nums text-slate-400 bg-[#111824] px-1.5">
                  Avg:{' '}
                  {metricMode === 'cost'
                    ? formatPKR(summary.avgBillAmount)
                    : `${summary.avgUnits} ${unitLabel}`}
                </span>
              </div>

              {summary.logs.map((log) => {
                const val = metricMode === 'cost' ? log.billAmount : log.unitsConsumed;
                const heightPct = Math.max(8, Math.round((val / maxChartValue) * 100));
                const isSelected = activeHoverLog?.id === log.id;

                return (
                  <button
                    key={log.id}
                    type="button"
                    onMouseEnter={() => setHoveredLogId(log.id)}
                    onFocus={() => setHoveredLogId(log.id)}
                    onClick={() => setHoveredLogId(log.id)}
                    className="flex-1 h-full flex flex-col justify-end items-center group focus:outline-none"
                  >
                    <span className="text-[11px] font-mono tabular-nums text-slate-300 mb-1.5 opacity-90 group-hover:opacity-100 truncate max-w-full">
                      {metricMode === 'cost'
                        ? `${Math.round(log.billAmount / 1000 * 10) / 10}k`
                        : log.unitsConsumed}
                    </span>
                    <div
                      className={`w-full max-w-[56px] rounded-t-md transition-all duration-200 ${
                        log.isSpike
                          ? isSelected
                            ? 'bg-rose-400'
                            : 'bg-rose-500/85 hover:bg-rose-400'
                          : isSelected
                          ? 'bg-emerald-400'
                          : 'bg-emerald-500/75 hover:bg-emerald-400'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-Axis Labels */}
            <div className="flex items-center gap-3 sm:gap-6 px-2 pt-3">
              {summary.logs.map((log) => (
                <div key={log.id} className="flex-1 text-center min-w-0">
                  <p className="text-xs font-mono text-slate-300 truncate">
                    {log.monthLabel.split(' ')[0]}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    {log.isSpike ? 'Spike' : log.monthLabel.split(' ')[1]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Monthly Archive Log Table */}
      <section className="bg-[#111824] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="text-base font-display font-semibold text-slate-100">
            {utilityType} Billing Archive
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {summary.logs.length} months logged
          </span>
        </div>

        {summary.logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0E141F]">
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4 text-right">Units ({unitLabel})</th>
                  <th className="py-3 px-4 text-right">Rate / Unit</th>
                  <th className="py-3 px-4 text-right">Total Bill</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {summary.logs
                  .slice()
                  .reverse()
                  .map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-100">{log.monthLabel}</p>
                        {log.notes && (
                          <p className="text-xs text-slate-400 truncate max-w-xs">
                            {log.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300">{log.provider}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                        {log.unitsConsumed} {log.unitLabel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400 text-xs">
                        Rs. {log.costPerUnit.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-100">
                        {formatPKR(log.billAmount)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {log.isSpike ? (
                          <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Spike (+{log.percentVsAvg}%)
                          </span>
                        ) : (
                          <span className="text-emerald-400">
                            Normal ({log.percentVsAvg >= 0 ? `+${log.percentVsAvg}%` : `${log.percentVsAvg}%`})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {log.proofUrl && (
                            <button
                              type="button"
                              onClick={() => onPreviewProof(log)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Meter
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteUtilityLog(log.id)}
                            aria-label={`Delete ${log.monthLabel} log`}
                            className="p-1.5 text-slate-500 hover:text-rose-400 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Log Monthly Utility Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#111824] border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-display font-semibold text-slate-100">
                Log Monthly {utilityType} Bill
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUtility} className="p-6 space-y-4">
              {formError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Billing Month
                  </label>
                  <input
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Provider
                  </label>
                  <input
                    type="text"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    placeholder={utilityType === 'Electricity' ? 'IESCO / WAPDA' : 'SNGPL'}
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Units Consumed ({unitLabel})
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={unitsConsumed}
                    onChange={(e) => setUnitsConsumed(e.target.value)}
                    placeholder={utilityType === 'Electricity' ? '340' : '85'}
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Total Bill (PKR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    placeholder="15400"
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Prev Meter Reading (Optional)
                  </label>
                  <input
                    type="number"
                    value={meterStart}
                    onChange={(e) => setMeterStart(e.target.value)}
                    placeholder="6225"
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Curr Meter Reading (Optional)
                  </label>
                  <input
                    type="number"
                    value={meterEnd}
                    onChange={(e) => setMeterEnd(e.target.value)}
                    placeholder="6565"
                    className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Meter / Bill Photo Proof (Optional)
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProofUpload}
                  className="hidden"
                />
                {proofUrl ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800">
                    <div className="flex items-center gap-3">
                      <img
                        src={proofUrl}
                        alt="Meter proof"
                        referrerPolicy="no-referrer"
                        className="w-14 h-10 object-cover rounded border border-slate-700"
                      />
                      <span className="text-xs text-emerald-400">Meter photo attached</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProofUrl(undefined)}
                      className="text-xs text-slate-400 hover:text-rose-400"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-3 px-4 rounded-lg border border-dashed border-slate-700 bg-[#0B0F17] hover:border-emerald-500/50 text-xs text-slate-300 flex items-center justify-center gap-2"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    Attach Meter Reading Photo
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Geyser usage or peak hour tariff note"
                  className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:text-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Save Utility Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
