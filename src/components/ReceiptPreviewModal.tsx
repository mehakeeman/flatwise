import React from 'react';
import { X } from 'lucide-react';
import { formatPKR, formatShortDate } from '../utils/formatters';

interface ReceiptPreviewModalProps {
  imageUrl: string | null;
  title: string;
  subtitle?: string;
  amount?: number;
  date?: string;
  notes?: string;
  onClose: () => void;
}

export const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({
  imageUrl,
  title,
  subtitle,
  amount,
  date,
  notes,
  onClose,
}) => {
  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#111824] border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-display font-semibold text-slate-100 truncate">
              {title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {subtitle && <span>{subtitle}</span>}
              {date && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatShortDate(date)}</span>
                </>
              )}
              {typeof amount === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    {formatPKR(amount)}
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#0B0F17] p-4 flex items-center justify-center max-h-[68vh] overflow-auto">
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[60vh] object-contain rounded-lg border border-slate-800"
          />
        </div>

        {notes && (
          <div className="px-5 py-3 border-t border-slate-800 text-xs text-slate-300">
            {notes}
          </div>
        )}
      </div>
    </div>
  );
};
