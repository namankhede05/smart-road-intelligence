import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Copy, Download, Trash2, X } from 'lucide-react';
import { DetectionRecord } from '../../types/detection';
import { StatusBadge } from '../common/StatusBadge';
import { formatConfidence, formatDuration, formatTimestamp } from '../../utils/formatters';
import { triggerFileDownload } from '../../utils/imageUtils';
import { useApp } from '../../context/AppContext';

interface HistoryDrawerProps {
  record: DetectionRecord | null;
  onClose: () => void;
  onRequestDelete: (record: DetectionRecord) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  record,
  onClose,
  onRequestDelete,
}) => {
  const { pushToast } = useApp();
  const [imageTab, setImageTab] = useState<'annotated' | 'original'>('annotated');

  useEffect(() => {
    setImageTab('annotated');
  }, [record?.id]);

  useEffect(() => {
    if (!record) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  const activeImage =
    imageTab === 'annotated'
      ? record?.annotatedImageRef || record?.originalImageRef
      : record?.originalImageRef || record?.annotatedImageRef;

  const handleCopyAll = async () => {
    if (!record || record.detections.length === 0) {
      pushToast('No bounding box coordinates available to copy.', 'info');
      return;
    }
    const text = record.detections
      .map(
        (d) =>
          `DET-${String(d.detectionId).padStart(2, '0')} (${(d.confidenceScore * 100).toFixed(
            1
          )}%): [${d.boundingBox.x1}, ${d.boundingBox.y1}, ${d.boundingBox.x2}, ${
            d.boundingBox.y2
          }]`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      pushToast('All bounding box coordinates copied to clipboard.', 'success');
    } catch {
      pushToast('Clipboard access unavailable.', 'warning');
    }
  };

  return (
    <AnimatePresence>
      {record ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-drawer-title"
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
            className="w-full max-w-2xl bg-surface-container border-l border-outline-variant h-full overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-gutter-md pb-gutter-sm border-b border-outline-variant">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-secondary">{record.id}</span>
                  <StatusBadge
                    label={record.processingStatus === 'completed' ? 'Completed' : 'Failed'}
                    tone={record.processingStatus === 'completed' ? 'success' : 'error'}
                  />
                  <StatusBadge label="Browser Local" tone="info" />
                </div>
                <h2
                  id="history-drawer-title"
                  className="font-headline text-headline-md text-on-surface truncate"
                >
                  {record.filename}
                </h2>
                <span className="font-body text-body-sm text-outline">
                  {record.roadName?.trim() || 'No road segment specified'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details drawer"
                className="w-9 h-9 rounded flex items-center justify-center bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {/* Image Comparison Tabs */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div
                  className="inline-flex rounded bg-surface-container-low border border-outline-variant p-1 gap-1"
                  role="tablist"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={imageTab === 'annotated'}
                    onClick={() => setImageTab('annotated')}
                    className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                      imageTab === 'annotated'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Annotated Image
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={imageTab === 'original'}
                    onClick={() => setImageTab('original')}
                    className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                      imageTab === 'original'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Original Image
                  </button>
                </div>
                <span className="font-mono text-mono-sm text-outline tabular-nums">
                  {record.imageDimensions.width > 0
                    ? `${record.imageDimensions.width} × ${record.imageDimensions.height}`
                    : 'Dimensions unavailable'}
                </span>
              </div>

              <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-container-lowest h-64 flex items-center justify-center">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={`${imageTab} preview for ${record.filename}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="font-body text-body-sm text-outline px-4 text-center">
                    Preview thumbnail unavailable for this record.
                  </span>
                )}
              </div>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block">Potholes</span>
                <span className="font-mono text-mono-md text-secondary tabular-nums">
                  {record.totalDetections}
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block">Avg Confidence</span>
                <span className="font-mono text-mono-md text-on-surface tabular-nums">
                  {formatConfidence(record.averageConfidence)}
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block">Latency</span>
                <span className="font-mono text-mono-md text-on-surface tabular-nums">
                  {formatDuration(record.durationMs)}
                </span>
              </div>
              <div className="rounded bg-surface-container-low p-gutter-sm border border-outline-variant">
                <span className="font-label text-label-sm text-outline block">Model</span>
                <span className="font-mono text-mono-sm text-on-surface truncate block">
                  {record.modelInfo}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-body-sm text-on-surface-variant px-gutter-sm py-gutter-xs rounded bg-surface-container-low border border-outline-variant">
              <span>Detection Timestamp</span>
              <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                {formatTimestamp(record.timestamp)}
              </span>
            </div>

            {record.errorMessage && (
              <div className="rounded bg-error-container/40 border border-error/40 p-gutter-sm text-body-sm text-on-error-container">
                {record.errorMessage}
              </div>
            )}

            {/* Individual Detections */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface">
                Individual Detections ({record.detections.length})
              </span>
              {record.detections.length === 0 ? (
                <p className="font-body text-body-sm text-outline">
                  No bounding boxes were recorded for this inspection.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-xs">
                  {record.detections.map((det) => (
                    <div
                      key={det.detectionId}
                      className="rounded bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-mono-sm text-success">
                          DET-{String(det.detectionId).padStart(2, '0')}
                        </span>
                        <span className="font-body text-body-sm text-on-surface capitalize">
                          {det.objectClass}
                        </span>
                      </div>
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        [{det.boundingBox.x1}, {det.boundingBox.y1}, {det.boundingBox.x2},{' '}
                        {det.boundingBox.y2}]
                      </span>
                      <span className="font-mono text-mono-sm text-secondary tabular-nums">
                        {(det.confidenceScore * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <footer className="mt-auto pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => void handleCopyAll()}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/40"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Coordinates</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(record)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-error-container/50 text-on-error-container font-label text-label-sm border border-error/40 hover:bg-error-container/70"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={!record.originalImageRef}
                  onClick={() =>
                    record.originalImageRef &&
                    triggerFileDownload(record.originalImageRef, record.filename)
                  }
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/40 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Original</span>
                </button>
                <button
                  type="button"
                  disabled={!record.annotatedImageRef}
                  onClick={() =>
                    record.annotatedImageRef &&
                    triggerFileDownload(record.annotatedImageRef, `annotated_${record.filename}`)
                  }
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25 hover:bg-primary-container/90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Annotated</span>
                </button>
              </div>
            </footer>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
