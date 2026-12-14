import { DetectionRecord } from '../types/detection';
import { LocationReport } from '../types/report';
import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';

export const STORAGE_KEYS = {
  DETECTION_RECORDS: 'sri_detection_records_v1',
  LOCATION_REPORTS: 'sri_location_reports_v1',
  SETTINGS: 'sri_settings_v1',
} as const;

function safeParseArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function loadDetectionRecords(): DetectionRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DETECTION_RECORDS);
    const items = safeParseArray<DetectionRecord>(raw);
    return items.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.filename === 'string' &&
        typeof item.timestamp === 'string'
    );
  } catch {
    return [];
  }
}

export function saveDetectionRecords(records: DetectionRecord[]): {
  ok: boolean;
  trimmedImages?: boolean;
} {
  try {
    window.localStorage.setItem(STORAGE_KEYS.DETECTION_RECORDS, JSON.stringify(records));
    return { ok: true };
  } catch {
    // If browser localStorage quota is exceeded, strip thumbnails from oldest records first
    // so genuine structured telemetry and recent previews remain preserved.
    const compacted = records.map((rec, idx) =>
      idx >= 5
        ? { ...rec, originalImageRef: '', annotatedImageRef: '' }
        : rec
    );
    try {
      window.localStorage.setItem(STORAGE_KEYS.DETECTION_RECORDS, JSON.stringify(compacted));
      return { ok: true, trimmedImages: true };
    } catch {
      const metadataOnly = records.map((rec) => ({
        ...rec,
        originalImageRef: '',
        annotatedImageRef: '',
      }));
      try {
        window.localStorage.setItem(STORAGE_KEYS.DETECTION_RECORDS, JSON.stringify(metadataOnly));
        return { ok: true, trimmedImages: true };
      } catch {
        return { ok: false };
      }
    }
  }
}

export function clearDetectionRecords(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.DETECTION_RECORDS);
  } catch {
    // Ignore storage access errors
  }
}

export function loadLocationReports(): LocationReport[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.LOCATION_REPORTS);
    const items = safeParseArray<LocationReport>(raw);
    return items.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.roadName === 'string' &&
        typeof item.reportDate === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocationReports(reports: LocationReport[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS.LOCATION_REPORTS, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

export function clearLocationReports(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.LOCATION_REPORTS);
  } catch {
    // Ignore storage access errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      confidenceThreshold:
        typeof parsed.confidenceThreshold === 'number' &&
        parsed.confidenceThreshold >= 0.1 &&
        parsed.confidenceThreshold <= 0.95
          ? parsed.confidenceThreshold
          : DEFAULT_SETTINGS.confidenceThreshold,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function getLocalStorageStats(): {
  totalBytes: number;
  detectionCount: number;
  reportCount: number;
} {
  let totalBytes = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('sri_')) {
        const value = window.localStorage.getItem(key) || '';
        totalBytes += (key.length + value.length) * 2;
      }
    }
  } catch {
    // Ignore storage access errors
  }

  return {
    totalBytes,
    detectionCount: loadDetectionRecords().length,
    reportCount: loadLocationReports().length,
  };
}
