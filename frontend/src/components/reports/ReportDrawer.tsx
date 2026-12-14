import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Download, Edit3, Trash2, X } from 'lucide-react';
import { LocationReport, ReportStatus } from '../../types/report';
import { StatusBadge } from '../common/StatusBadge';
import { exportSingleReportJson } from '../../utils/exportUtils';

interface ReportDrawerProps {
  report: LocationReport | null;
  onClose: () => void;
  onEdit: (report: LocationReport) => void;
  onDelete: (report: LocationReport) => void;
  onStatusChange: (report: LocationReport, status: ReportStatus) => void;
}

const severityToneMap = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'error',
} as const;

export const ReportDrawer: React.FC<ReportDrawerProps> = ({
  report,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}) => {
  useEffect(() => {
    if (!report) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [report, onClose]);

  return (
    <AnimatePresence>
      {report ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-drawer-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-scrim/70 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="w-full max-w-xl bg-surface-container border-l border-outline-variant h-full overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-gutter-md pb-gutter-sm border-b border-outline-variant">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-secondary">{report.id}</span>
                  <StatusBadge label="Browser Local" tone="info" />
                </div>
                <h2
                  id="report-drawer-title"
                  className="font-headline text-headline-md text-on-surface truncate"
                >
                  {report.roadName}
                </h2>
                <span className="font-body text-body-sm text-outline">
                  {report.areaDescription}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close report details"
                className="w-9 h-9 rounded flex items-center justify-center bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {report.supportingImageDataUrl ? (
              <img
                src={report.supportingImageDataUrl}
                alt={`Supporting inspection photo for ${report.roadName}`}
                className="w-full h-52 object-cover rounded-md border border-outline-variant"
              />
            ) : (
              <div className="w-full h-32 rounded-md border border-dashed border-outline-variant bg-surface-container-low flex items-center justify-center">
                <span className="font-body text-body-sm text-outline">
                  No supporting image attached to this report
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block mb-1">Severity</span>
                <StatusBadge
                  label={report.severity.charAt(0).toUpperCase() + report.severity.slice(1)}
                  tone={severityToneMap[report.severity]}
                />
              </div>
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block mb-1">Status</span>
                <select
                  value={report.status}
                  onChange={(e) => onStatusChange(report, e.target.value as ReportStatus)}
                  aria-label="Update report status"
                  className="w-full rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-2 py-1 font-label text-label-sm focus:border-secondary focus:outline-none"
                >
                  <option value="open">Open</option>
                  <option value="under_review">Under Review</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block mb-1">Reported</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {report.reportDate}
                </span>
              </div>
            </div>

            <div className="rounded bg-surface-container-low p-gutter-md border border-outline-variant flex flex-col gap-1">
              <span className="font-label text-label-sm text-outline uppercase">
                Issue Description
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                {report.issueDescription}
              </p>
              {report.notes && (
                <span className="font-mono text-mono-sm text-outline mt-2">
                  Note: {report.notes}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface">Report Activity</span>
              <div className="flex flex-col gap-1.5">
                {report.history.map((entry, idx) => (
                  <div
                    key={idx}
                    className="font-mono text-mono-sm text-on-surface-variant px-gutter-sm py-1.5 rounded bg-surface-container-low border border-outline-variant"
                  >
                    {entry}
                  </div>
                ))}
              </div>
            </div>

            <footer className="mt-auto pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => onDelete(report)}
                  className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-sm rounded bg-error-container/60 text-on-error-container font-label text-label-sm border border-error/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportSingleReportJson(report)}
                  className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => onEdit(report)}
                  className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {report.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(report, 'resolved')}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Resolved</span>
                  </button>
                )}
              </div>
            </footer>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
