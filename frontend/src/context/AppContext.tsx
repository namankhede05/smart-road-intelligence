import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BackendConnectionStatus,
  DetectionRecord,
  ModelInfoResponse,
} from '../types/detection';
import { LocationReport } from '../types/report';
import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';
import { fetchHealth, fetchModelInfo } from '../services/detectionService';
import { isValidHttpUrl } from '../services/apiClient';
import {
  clearDetectionRecords,
  clearLocationReports,
  loadDetectionRecords,
  loadLocationReports,
  loadSettings,
  saveDetectionRecords,
  saveLocationReports,
  saveSettings,
} from '../services/storageService';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (next: Partial<AppSettings>) => void;
  resetSettings: () => void;
  connection: BackendConnectionStatus;
  modelInfo: ModelInfoResponse | null;
  refreshConnection: (overrideBaseUrl?: string) => Promise<BackendConnectionStatus>;
  records: DetectionRecord[];
  addDetectionRecord: (record: DetectionRecord) => { trimmedImages?: boolean };
  deleteDetectionRecord: (id: string) => void;
  clearAllDetections: () => void;
  reports: LocationReport[];
  upsertReport: (report: LocationReport) => void;
  deleteReport: (id: string) => void;
  clearAllReports: () => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  prefersReducedMotion: boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [records, setRecords] = useState<DetectionRecord[]>(() => loadDetectionRecords());
  const [reports, setReports] = useState<LocationReport[]>(() => loadLocationReports());
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  const [connection, setConnection] = useState<BackendConnectionStatus>({
    state: 'checking',
    latencyMs: null,
    lastCheckedAt: null,
    health: null,
    errorMessage: null,
  });
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);

  const checkControllerRef = useRef<AbortController | null>(null);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme, density, and reduced-motion preferences onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-density', settings.density);
  }, [settings.theme, settings.density]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(media.matches);
    const listener = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const refreshConnection = useCallback(
    async (overrideBaseUrl?: string): Promise<BackendConnectionStatus> => {
      const targetUrl = overrideBaseUrl ?? settings.apiBaseUrl;
      if (!isValidHttpUrl(targetUrl)) {
        const nextStatus: BackendConnectionStatus = {
          state: 'error',
          latencyMs: null,
          lastCheckedAt: new Date().toISOString(),
          health: null,
          errorMessage: 'API base URL must start with http:// or https://.',
        };
        setConnection(nextStatus);
        setModelInfo(null);
        return nextStatus;
      }

      checkControllerRef.current?.abort();
      const controller = new AbortController();
      checkControllerRef.current = controller;

      setConnection((prev) => ({
        ...prev,
        state: 'checking',
        errorMessage: null,
      }));

      try {
        const { health, latencyMs } = await fetchHealth(targetUrl, controller.signal);
        let loadedModel: ModelInfoResponse | null = null;
        try {
          loadedModel = await fetchModelInfo(targetUrl, controller.signal);
        } catch {
          loadedModel = null;
        }

        const isHealthy = health.service_ready === true;
        const nextStatus: BackendConnectionStatus = {
          state: isHealthy ? 'connected' : 'error',
          latencyMs,
          lastCheckedAt: new Date().toISOString(),
          health,
          errorMessage: isHealthy
            ? null
            : health.model_status || 'Backend responded, but the detection model is not ready.',
        };
        setConnection(nextStatus);
        setModelInfo(loadedModel);
        return nextStatus;
      } catch (err) {
        if (controller.signal.aborted) {
          const abortedStatus: BackendConnectionStatus = {
            state: 'disconnected',
            latencyMs: null,
            lastCheckedAt: new Date().toISOString(),
            health: null,
            errorMessage: 'Connection check cancelled.',
          };
          return abortedStatus;
        }

        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the FastAPI backend.';
        const failedStatus: BackendConnectionStatus = {
          state: 'disconnected',
          latencyMs: null,
          lastCheckedAt: new Date().toISOString(),
          health: null,
          errorMessage: message,
        };
        setConnection(failedStatus);
        setModelInfo(null);
        return failedStatus;
      }
    },
    [settings.apiBaseUrl]
  );

  // Initial health check + periodic background check every 30s
  useEffect(() => {
    void refreshConnection();
    const intervalId = window.setInterval(() => {
      void refreshConnection();
    }, 30000);
    return () => {
      window.clearInterval(intervalId);
      checkControllerRef.current?.abort();
    };
  }, [refreshConnection]);

  const updateSettings = useCallback((next: Partial<AppSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...next };
      saveSettings(merged);
      return merged;
    });
  }, []);

  const resetSettings = useCallback(() => {
    const fresh = { ...DEFAULT_SETTINGS };
    setSettings(fresh);
    saveSettings(fresh);
  }, []);

  const addDetectionRecord = useCallback((record: DetectionRecord) => {
    let result: { ok: boolean; trimmedImages?: boolean } = { ok: true };
    setRecords((prev) => {
      const updated = [record, ...prev];
      result = saveDetectionRecords(updated);
      return updated;
    });
    return { trimmedImages: result.trimmedImages };
  }, []);

  const deleteDetectionRecord = useCallback((id: string) => {
    setRecords((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveDetectionRecords(updated);
      return updated;
    });
  }, []);

  const clearAllDetections = useCallback(() => {
    setRecords([]);
    clearDetectionRecords();
  }, []);

  const upsertReport = useCallback((report: LocationReport) => {
    setReports((prev) => {
      const exists = prev.some((r) => r.id === report.id);
      const updated = exists
        ? prev.map((r) => (r.id === report.id ? report : r))
        : [report, ...prev];
      saveLocationReports(updated);
      return updated;
    });
  }, []);

  const deleteReport = useCallback((id: string) => {
    setReports((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      saveLocationReports(updated);
      return updated;
    });
  }, []);

  const clearAllReports = useCallback(() => {
    setReports([]);
    clearLocationReports();
  }, []);

  const prefersReducedMotion =
    systemReducedMotion || settings.reducedMotion || !settings.animationsEnabled;

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      resetSettings,
      connection,
      modelInfo,
      refreshConnection,
      records,
      addDetectionRecord,
      deleteDetectionRecord,
      clearAllDetections,
      reports,
      upsertReport,
      deleteReport,
      clearAllReports,
      globalSearch,
      setGlobalSearch,
      toasts,
      pushToast,
      dismissToast,
      prefersReducedMotion,
    }),
    [
      settings,
      updateSettings,
      resetSettings,
      connection,
      modelInfo,
      refreshConnection,
      records,
      addDetectionRecord,
      deleteDetectionRecord,
      clearAllDetections,
      reports,
      upsertReport,
      deleteReport,
      clearAllReports,
      globalSearch,
      toasts,
      pushToast,
      dismissToast,
      prefersReducedMotion,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
