import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import { DetectionItem, ImageDimensions } from '../../types/detection';
import { useApp } from '../../context/AppContext';

interface DetectionTableProps {
  detections: DetectionItem[];
  imageDimensions: ImageDimensions | null;
  modelInfo: string;
  confidenceThreshold: number;
}

export const DetectionTable: React.FC<DetectionTableProps> = ({
  detections,
  imageDimensions,
  modelInfo,
  confidenceThreshold,
}) => {
  const { pushToast } = useApp();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopyCoords = async (det: DetectionItem) => {
    const coordsText = `[${det.boundingBox.x1}, ${det.boundingBox.y1}, ${det.boundingBox.x2}, ${det.boundingBox.y2}]`;
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopiedId(det.detectionId);
      pushToast(`Copied coordinates for detection #${det.detectionId}`, 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      pushToast('Clipboard access unavailable in this browser.', 'warning');
    }
  };

  if (detections.length === 0) {
    return (
      <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-lg text-center">
        <p className="font-title text-title-md text-on-surface">No potholes detected</p>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          The YOLOv8 model completed inference and did not detect any potholes in this frame.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded bg-surface-container-lowest border border-outline-variant">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-low">
            <th scope="col" className="px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-outline">
              Detection ID
            </th>
            <th scope="col" className="px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-outline">
              Object Class
            </th>
            <th scope="col" className="px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-outline">
              Confidence
            </th>
            <th scope="col" className="px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-outline">
              Bounding Box (x1, y1, x2, y2)
            </th>
            <th scope="col" className="px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-outline text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {detections.map((det) => {
            const pct = det.confidenceScore * 100;
            const meetsThreshold = det.confidenceScore >= confidenceThreshold;
            const isExpanded = expandedId === det.detectionId;
            const width = Math.max(0, Math.round(det.boundingBox.x2 - det.boundingBox.x1));
            const height = Math.max(0, Math.round(det.boundingBox.y2 - det.boundingBox.y1));

            return (
              <React.Fragment key={det.detectionId}>
                <tr className="hover:bg-surface-container-high/50 transition-colors duration-state-change">
                  <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm">
                    <span className="px-2 py-0.5 rounded-full bg-success-container/60 text-success border border-success/30">
                      DET-{String(det.detectionId).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface capitalize">
                    {det.objectClass}
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums">
                    <span className={meetsThreshold ? 'text-success' : 'text-warning'}>
                      {pct.toFixed(1)}%
                    </span>
                    {!meetsThreshold && (
                      <span className="ml-2 text-outline font-body text-body-sm">
                        (Below threshold)
                      </span>
                    )}
                  </td>
                  <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    [{det.boundingBox.x1}, {det.boundingBox.y1}, {det.boundingBox.x2},{' '}
                    {det.boundingBox.y2}]
                  </td>
                  <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleCopyCoords(det)}
                        className="inline-flex items-center gap-1 font-label text-label-sm text-secondary hover:underline"
                      >
                        {copiedId === det.detectionId ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copy Coordinates</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) =>
                            prev === det.detectionId ? null : det.detectionId
                          )
                        }
                        className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-on-surface"
                      >
                        <span>Details</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
                {isExpanded && (
                  <tr className="bg-surface-container-low/60">
                    <td
                      colSpan={5}
                      className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-on-surface-variant"
                    >
                      Box Size: {width} × {height} px · Area: {(width * height).toLocaleString()} px²
                      {imageDimensions
                        ? ` · Image: ${imageDimensions.width} × ${imageDimensions.height} px`
                        : ''}
                      {` · Model: ${modelInfo}`}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
