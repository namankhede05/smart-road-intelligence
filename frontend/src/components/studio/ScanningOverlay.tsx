import React from 'react';
import { XCircle } from 'lucide-react';

interface ScanningOverlayProps {
  progressPct: number;
  statusMessage: string;
  onCancel: () => void;
}

export const ScanningOverlay: React.FC<ScanningOverlayProps> = ({
  progressPct,
  statusMessage,
  onCancel,
}) => {
  const circumference = 125.6;
  const dashOffset = circumference - (Math.min(100, Math.max(0, progressPct)) / 100) * circumference;

  return (
    <div className="absolute inset-0 bg-surface-dim/80 backdrop-blur-[2px] flex flex-col items-center justify-center gap-gutter-sm px-gutter-lg z-10">
      <div className="scan-line absolute left-0 right-0 h-0.5 bg-secondary shadow-[0_0_14px_#4CD7F6]" />

      <div className="relative w-14 h-14 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="none" stroke="#2C303D" strokeWidth="3.5" />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="#4CD7F6"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 220ms ease-out' }}
          />
        </svg>
        <span className="absolute font-mono text-mono-sm text-secondary tabular-nums">
          {Math.round(progressPct)}%
        </span>
      </div>

      <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-secondary/50 font-mono text-mono-md text-on-surface text-center">
        {statusMessage}
      </span>

      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-surface-container-high border border-outline-variant font-label text-label-sm text-error hover:border-error/50 transition-colors duration-state-change"
      >
        <XCircle className="w-3.5 h-3.5" />
        <span>Cancel Analysis</span>
      </button>
    </div>
  );
};
