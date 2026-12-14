import { DetectionRecord } from '../types/detection';

export type DateRangeFilter = 'all' | 'today' | '7d' | '30d';
export type TrendGranularity = 'daily' | 'weekly' | 'monthly';

export function isWithinDateRange(isoTimestamp: string, range: DateRangeFilter): boolean {
  if (range === 'all') return true;
  const target = new Date(isoTimestamp);
  if (Number.isNaN(target.getTime())) return false;

  const now = new Date();
  if (range === 'today') {
    return (
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate()
    );
  }

  const days = range === '7d' ? 7 : 30;
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  return target.getTime() >= cutoff;
}

export interface TrendBucket {
  key: string;
  label: string;
  potholes: number;
  images: number;
}

export function buildTrendSeries(
  records: DetectionRecord[],
  granularity: TrendGranularity
): TrendBucket[] {
  const map = new Map<string, TrendBucket>();

  const sorted = [...records].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  for (const rec of sorted) {
    const d = new Date(rec.timestamp);
    if (Number.isNaN(d.getTime())) continue;

    let key = '';
    let label = '';

    if (granularity === 'daily') {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (granularity === 'weekly') {
      const startOfWeek = new Date(d);
      const day = startOfWeek.getDay();
      startOfWeek.setDate(startOfWeek.getDate() - day);
      key = `${startOfWeek.getFullYear()}-W-${String(startOfWeek.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(startOfWeek.getDate()).padStart(2, '0')}`;
      label = `Wk of ${startOfWeek.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    }

    const existing = map.get(key) || { key, label, potholes: 0, images: 0 };
    existing.potholes += rec.totalDetections;
    existing.images += 1;
    map.set(key, existing);
  }

  return Array.from(map.values());
}

export interface ConfidenceBucket {
  range: string;
  count: number;
}

export function buildConfidenceHistogram(records: DetectionRecord[]): ConfidenceBucket[] {
  const buckets: ConfidenceBucket[] = [
    { range: '0-50%', count: 0 },
    { range: '50-60%', count: 0 },
    { range: '60-70%', count: 0 },
    { range: '70-80%', count: 0 },
    { range: '80-90%', count: 0 },
    { range: '90-100%', count: 0 },
  ];

  for (const rec of records) {
    for (const det of rec.detections) {
      const pct = det.confidenceScore * 100;
      if (pct < 50) buckets[0].count += 1;
      else if (pct < 60) buckets[1].count += 1;
      else if (pct < 70) buckets[2].count += 1;
      else if (pct < 80) buckets[3].count += 1;
      else if (pct < 90) buckets[4].count += 1;
      else buckets[5].count += 1;
    }
  }

  return buckets;
}

export interface RoadSummary {
  roadName: string;
  totalPotholes: number;
  imagesAnalyzed: number;
  averageConfidence: number | null;
  lastDetectionAt: string;
}

export function buildRoadSummaries(records: DetectionRecord[]): RoadSummary[] {
  const map = new Map<
    string,
    {
      roadName: string;
      totalPotholes: number;
      imagesAnalyzed: number;
      confSum: number;
      confCount: number;
      lastDetectionAt: string;
    }
  >();

  for (const rec of records) {
    const road = rec.roadName?.trim();
    if (!road) continue;

    const existing = map.get(road) || {
      roadName: road,
      totalPotholes: 0,
      imagesAnalyzed: 0,
      confSum: 0,
      confCount: 0,
      lastDetectionAt: rec.timestamp,
    };

    existing.totalPotholes += rec.totalDetections;
    existing.imagesAnalyzed += 1;

    for (const det of rec.detections) {
      existing.confSum += det.confidenceScore * 100;
      existing.confCount += 1;
    }

    if (new Date(rec.timestamp).getTime() > new Date(existing.lastDetectionAt).getTime()) {
      existing.lastDetectionAt = rec.timestamp;
    }

    map.set(road, existing);
  }

  return Array.from(map.values())
    .map((entry) => ({
      roadName: entry.roadName,
      totalPotholes: entry.totalPotholes,
      imagesAnalyzed: entry.imagesAnalyzed,
      averageConfidence:
        entry.confCount > 0 ? Number((entry.confSum / entry.confCount).toFixed(1)) : null,
      lastDetectionAt: entry.lastDetectionAt,
    }))
    .sort((a, b) => b.totalPotholes - a.totalPotholes);
}

export function computeOverallStats(records: DetectionRecord[]) {
  const totalImages = records.length;
  const completed = records.filter((r) => r.processingStatus === 'completed');
  const failed = records.filter((r) => r.processingStatus === 'failed');
  const totalPotholes = completed.reduce((sum, r) => sum + r.totalDetections, 0);

  let confSum = 0;
  let confCount = 0;
  for (const rec of completed) {
    for (const det of rec.detections) {
      confSum += det.confidenceScore * 100;
      confCount += 1;
    }
  }

  const averageConfidence = confCount > 0 ? Number((confSum / confCount).toFixed(1)) : null;

  return {
    totalImages,
    completedCount: completed.length,
    failedCount: failed.length,
    totalPotholes,
    averageConfidence,
  };
}
