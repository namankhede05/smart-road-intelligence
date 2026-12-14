import { DetectionRecord } from '../types/detection';
import { LocationReport } from '../types/report';
import { formatTimestamp } from './formatters';

function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportDetectionsCsv(records: DetectionRecord[], filename = 'road-detections.csv'): void {
  const header = [
    'Detection ID',
    'Filename',
    'Road Segment',
    'Status',
    'Total Potholes',
    'Average Confidence (%)',
    'Image Width',
    'Image Height',
    'Duration (ms)',
    'Model',
    'Timestamp',
  ];

  const rows = records.map((r) => [
    escapeCsv(r.id),
    escapeCsv(r.filename),
    escapeCsv(r.roadName || 'Unspecified'),
    escapeCsv(r.processingStatus),
    escapeCsv(r.totalDetections),
    escapeCsv(r.averageConfidence !== null ? r.averageConfidence.toFixed(1) : ''),
    escapeCsv(r.imageDimensions.width),
    escapeCsv(r.imageDimensions.height),
    escapeCsv(r.durationMs),
    escapeCsv(r.modelInfo),
    escapeCsv(formatTimestamp(r.timestamp)),
  ]);

  const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
  downloadTextFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportAnalyticsSummaryJson(
  records: DetectionRecord[],
  summary: Record<string, unknown>,
  filename = 'road-analytics-summary.json'
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: 'Browser localStorage inspection records',
    recordCount: records.length,
    summary,
    records: records.map(({ originalImageRef: _o, annotatedImageRef: _a, ...rest }) => rest),
  };
  downloadTextFile(JSON.stringify(payload, null, 2), filename, 'application/json');
}

export function exportReportsCsv(reports: LocationReport[], filename = 'location-reports.csv'): void {
  const header = [
    'Report ID',
    'Road Name',
    'Location / Area',
    'Severity',
    'Status',
    'Report Date',
    'Issue Description',
    'Notes',
  ];

  const rows = reports.map((r) => [
    escapeCsv(r.id),
    escapeCsv(r.roadName),
    escapeCsv(r.areaDescription),
    escapeCsv(r.severity),
    escapeCsv(r.status.replace('_', ' ')),
    escapeCsv(r.reportDate),
    escapeCsv(r.issueDescription),
    escapeCsv(r.notes || ''),
  ]);

  const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
  downloadTextFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportSingleReportJson(report: LocationReport): void {
  const { supportingImageDataUrl: _img, ...rest } = report;
  downloadTextFile(
    JSON.stringify(rest, null, 2),
    `${report.id.toLowerCase()}.json`,
    'application/json'
  );
}
