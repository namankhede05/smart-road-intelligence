import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Network,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { isValidHttpUrl, normalizeBaseUrl } from '../services/apiClient';
import { getLocalStorageStats } from '../services/storageService';
import { DEFAULT_API_BASE_URL, DensityOption, PreviewModeOption, ThemeOption } from '../types/settings';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetSettings,
    connection,
    modelInfo,
    refreshConnection,
    records,
    reports,
    clearAllDetections,
    clearAllReports,
    pushToast,
  } = useApp();

  const [apiUrlInput, setApiUrlInput] = useState(settings.apiBaseUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [confThreshold, setConfThreshold] = useState(settings.confidenceThreshold);
  const [previewMode, setPreviewMode] = useState<PreviewModeOption>(settings.defaultPreviewMode);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  useEffect(() => {
    setApiUrlInput(settings.apiBaseUrl);
    setConfThreshold(settings.confidenceThreshold);
    setPreviewMode(settings.defaultPreviewMode);
  }, [settings]);

  const storageStats = getLocalStorageStats();

  const handleTestConnection = async () => {
    if (!isValidHttpUrl(apiUrlInput)) {
      setUrlError('Enter a valid HTTP or HTTPS base URL (for example, http://127.0.0.1:8000).');
      return;
    }
    setUrlError(null);
    const clean = normalizeBaseUrl(apiUrlInput);
    const res = await refreshConnection(clean);
    if (res.state === 'connected') {
      pushToast(`Connected to FastAPI backend (${res.latencyMs ?? 0} ms).`, 'success');
    } else {
      pushToast(res.errorMessage || 'Backend connection failed.', 'error');
    }
  };

  const handleSaveApiUrl = async () => {
    if (!isValidHttpUrl(apiUrlInput)) {
      setUrlError('Enter a valid HTTP or HTTPS base URL (for example, http://127.0.0.1:8000).');
      return;
    }
    setUrlError(null);
    const clean = normalizeBaseUrl(apiUrlInput);
    updateSettings({ apiBaseUrl: clean });
    await refreshConnection(clean);
    pushToast('Backend API URL saved.', 'success');
  };

  const handleSavePreferences = () => {
    updateSettings({
      confidenceThreshold: confThreshold,
      defaultPreviewMode: previewMode,
    });
    pushToast('Detection preferences saved.', 'success');
  };

  const handleClearStorage = () => {
    clearAllDetections();
    clearAllReports();
    setClearModalOpen(false);
    pushToast('Cleared all locally saved detections and road reports.', 'info');
  };

  const handleResetAllSettings = () => {
    resetSettings();
    pushToast('Settings restored to defaults.', 'info');
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-surface">
              Settings
            </h1>
            <StatusBadge label="Local Preferences" tone="info" dot />
          </div>
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
            Configure the FastAPI inference endpoint, client-side confidence threshold filter,
            browser storage, and interface accessibility preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAllSettings}
          className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/40 transition-colors self-start lg:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Defaults</span>
        </button>
      </motion.section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        {/* 1. Backend API Configuration (7 cols) */}
        <article className="theme-surface-card lg:col-span-7 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-start justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Backend API Configuration
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  FastAPI base URL used for health checks, model inspection, and YOLOv8 detection
                </p>
              </div>
              <StatusBadge
                label={
                  connection.state === 'connected'
                    ? 'Connected'
                    : connection.state === 'checking'
                    ? 'Checking...'
                    : connection.state === 'error'
                    ? 'Model Issue'
                    : 'Disconnected'
                }
                tone={
                  connection.state === 'connected'
                    ? 'success'
                    : connection.state === 'checking'
                    ? 'info'
                    : connection.state === 'error'
                    ? 'error'
                    : 'neutral'
                }
                dot
                pulse={connection.state === 'checking'}
              />
            </header>

            {urlError && (
              <div
                role="alert"
                className="rounded bg-error-container/50 border border-error/40 px-gutter-sm py-gutter-xs flex items-center gap-gutter-xs text-body-sm text-on-error-container"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{urlError}</span>
              </div>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface">API Base URL</span>
              <input
                type="url"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder={DEFAULT_API_BASE_URL}
                className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-md py-gutter-sm font-mono text-mono-md focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              />
              <span className="font-body text-body-sm text-outline">
                Default: <code className="font-mono text-mono-sm text-secondary">{DEFAULT_API_BASE_URL}</code>
              </span>
            </label>

            <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-label text-label-sm text-outline uppercase">
                  Health Endpoint Status (GET /health)
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                  {connection.state === 'connected'
                    ? `${connection.health?.status || 'healthy'} · ${
                        connection.latencyMs ?? 0
                      } ms`
                    : connection.errorMessage || 'Backend unreachable'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleTestConnection()}
                className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-lg border border-outline-variant hover:border-secondary/40 transition-colors"
              >
                <Network className="w-4 h-4" />
                <span>Test Connection</span>
              </button>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={() => {
                setApiUrlInput(DEFAULT_API_BASE_URL);
                updateSettings({ apiBaseUrl: DEFAULT_API_BASE_URL });
                void refreshConnection(DEFAULT_API_BASE_URL);
                pushToast('Restored default backend URL.', 'info');
              }}
              className="px-gutter-sm py-gutter-xs rounded bg-surface-container-low text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface transition-colors"
            >
              Use Default URL
            </button>

            <button
              type="button"
              onClick={() => void handleSaveApiUrl()}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Configuration</span>
            </button>
          </footer>
        </article>

        {/* 2. Live YOLOv8 Model Information (5 cols) */}
        <article className="theme-surface-card lg:col-span-5 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">YOLOv8 Model Info</h2>
              <StatusBadge
                label={modelInfo ? 'Live Backend Data' : 'Offline'}
                tone={modelInfo ? 'success' : 'neutral'}
              />
            </header>
            <p className="font-body text-body-sm text-on-surface-variant">
              Retrieved live from <code className="font-mono text-mono-sm text-secondary">GET /model_info</code>.
            </p>

            {modelInfo ? (
              <dl className="divide-y divide-outline-variant">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="font-body text-body-sm text-on-surface-variant">Model Status</dt>
                  <dd className="font-mono text-mono-sm text-success capitalize">
                    {modelInfo.model_status}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="font-body text-body-sm text-on-surface-variant">Model Type</dt>
                  <dd className="font-mono text-mono-sm text-on-surface text-right">
                    {modelInfo.model_type || '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="font-body text-body-sm text-on-surface-variant">PyTorch Version</dt>
                  <dd className="font-mono text-mono-sm text-on-surface">
                    {connection.health?.pytorch_version || '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="font-body text-body-sm text-on-surface-variant">
                    Supported Formats
                  </dt>
                  <dd className="font-mono text-mono-sm text-outline text-right">
                    {(modelInfo.input_requirements?.supported_formats || []).join(', ') || '—'}
                  </dd>
                </div>
                <div className="pt-2 flex flex-col gap-1.5">
                  <dt className="font-body text-body-sm text-on-surface-variant">
                    Detection Classes ({modelInfo.total_classes ?? 0})
                  </dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {(modelInfo.model_classes || []).length > 0 ? (
                      modelInfo.model_classes!.map((cls) => (
                        <span
                          key={cls}
                          className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-secondary"
                        >
                          {cls}
                        </span>
                      ))
                    ) : (
                      <span className="font-body text-body-sm text-outline">None reported</span>
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <div className="rounded bg-surface-container-low border border-dashed border-outline-variant p-gutter-md text-center">
                <p className="font-body text-body-sm text-on-surface-variant">
                  Connect to the FastAPI backend to load live model weights and class metadata.
                </p>
              </div>
            )}
          </div>
        </article>

        {/* 3. Detection Preferences (6 cols) */}
        <article className="theme-surface-card lg:col-span-6 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <header>
              <h2 className="font-headline text-headline-md text-on-surface">
                Detection Preferences
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Client-side display threshold and Studio comparison preferences
              </p>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="conf-slider" className="font-label text-label-lg text-on-surface">
                  Confidence Highlight Threshold
                </label>
                <span className="font-mono text-mono-md text-secondary tabular-nums">
                  {Math.round(confThreshold * 100)}% ({confThreshold.toFixed(2)})
                </span>
              </div>
              <input
                id="conf-slider"
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={confThreshold}
                onChange={(e) => setConfThreshold(Number(e.target.value))}
                className="w-full accent-secondary cursor-pointer"
              />
              <div className="flex justify-between font-mono text-mono-sm text-outline">
                <span>10% (Broad)</span>
                <span>95% (Strict)</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="preview-pref" className="font-label text-label-sm text-outline">
                Default Studio Comparison Mode
              </label>
              <select
                id="preview-pref"
                value={previewMode}
                onChange={(e) => setPreviewMode(e.target.value as PreviewModeOption)}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
              >
                <option value="side_by_side">Side-by-Side (Original + Annotated)</option>
                <option value="split_slider">Interactive Split Slider</option>
              </select>
            </div>

            <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-sm text-on-surface">
                  JPG
                </span>
                <span className="px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-sm text-on-surface">
                  JPEG
                </span>
                <span className="px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-sm text-on-surface">
                  PNG
                </span>
              </div>
              <span className="font-mono text-mono-sm text-outline">Studio Max Upload: 25 MB</span>
            </div>
          </div>

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={handleSavePreferences}
              className="px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25 hover:bg-primary-container/90"
            >
              Save Preferences
            </button>
          </footer>
        </article>

        {/* 4. Local Storage Settings (6 cols) */}
        <article className="theme-surface-card lg:col-span-6 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Browser Storage</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Device-local persistence for inspection history and road reports
                </p>
              </div>
              <StatusBadge label="Local Only" tone="neutral" />
            </header>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-outline uppercase">
                  Storage Used
                </span>
                <span className="font-display text-headline-md text-secondary tabular-nums">
                  {(storageStats.totalBytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-outline uppercase">
                  Saved Items
                </span>
                <span className="font-display text-headline-md text-on-surface tabular-nums">
                  {records.length} scans · {reports.length} reports
                </span>
              </div>
            </div>

            <p className="font-body text-body-sm text-on-surface-variant">
              Inspection records and location reports are saved in browser{' '}
              <code className="font-mono text-mono-sm text-secondary">localStorage</code> only. No
              cloud database is connected.
            </p>
          </div>

          <footer className="flex items-center justify-end pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              disabled={records.length === 0 && reports.length === 0}
              onClick={() => setClearModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-error-container/50 text-on-error-container font-label text-label-sm border border-error/40 hover:bg-error-container/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Local History</span>
            </button>
          </footer>
        </article>

        {/* 5. Appearance & Accessibility (6 cols) */}
        <article className="theme-surface-card lg:col-span-6 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-md text-on-surface">
              Appearance &amp; Accessibility
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Customize surface contrast, layout density, and motion behavior
            </p>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label htmlFor="theme-select" className="font-label text-label-sm text-outline">
                Surface Theme
              </label>
              <select
                id="theme-select"
                value={settings.theme}
                onChange={(e) => {
                  updateSettings({ theme: e.target.value as ThemeOption });
                  pushToast('Surface theme updated.', 'info');
                }}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
              >
                <option value="dark_navy">Dark Navy (Default)</option>
                <option value="charcoal_high">Charcoal High-Contrast</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="density-select" className="font-label text-label-sm text-outline">
                Layout Density
              </label>
              <select
                id="density-select"
                value={settings.density}
                onChange={(e) => {
                  updateSettings({ density: e.target.value as DensityOption });
                  pushToast('Layout density updated.', 'info');
                }}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:outline-none"
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col divide-y divide-outline-variant">
            <label className="py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer">
              <span className="flex flex-col">
                <span className="font-label text-label-lg text-on-surface">
                  Interface Animations
                </span>
                <span className="font-body text-body-sm text-outline">
                  Smooth panel transitions and hover elevation
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.animationsEnabled}
                onChange={(e) => updateSettings({ animationsEnabled: e.target.checked })}
                className="w-4 h-4 rounded bg-surface-container-lowest border-outline-variant text-primary-container focus:ring-secondary"
              />
            </label>

            <label className="py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer">
              <span className="flex flex-col">
                <span className="font-label text-label-lg text-on-surface">
                  Reduced Motion Mode
                </span>
                <span className="font-body text-body-sm text-outline">
                  Minimize motion effects across all pages
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="w-4 h-4 rounded bg-surface-container-lowest border-outline-variant text-primary-container focus:ring-secondary"
              />
            </label>
          </div>
        </article>

        {/* 6. Application Information (6 cols) */}
        <article className="theme-surface-card lg:col-span-6 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-md text-on-surface">
              Application Information
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Platform stack, backend integration routes, and attribution
            </p>
          </header>

          <dl className="divide-y divide-outline-variant">
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Application</dt>
              <dd className="font-title text-title-md text-on-surface">Smart Road Intelligence</dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Frontend Stack</dt>
              <dd className="font-mono text-mono-sm text-secondary">
                React · TypeScript · Vite · Tailwind
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Inference Backend</dt>
              <dd className="font-mono text-mono-sm text-on-surface">
                FastAPI · OpenCV · YOLOv8
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Connected Routes</dt>
              <dd className="font-mono text-mono-sm text-outline text-right">
                /health, /model_info, /detect, /detect_with_visualization
              </dd>
            </div>
            <div className="pt-2">
              <dt className="font-body text-body-sm text-on-surface-variant mb-1">Attribution</dt>
              <dd className="font-body text-body-sm text-outline">
                Powered by the existing custom-trained YOLOv8 model and FastAPI service preserved
                in this repository, paired with a custom-built React interface.
              </dd>
            </div>
          </dl>
        </article>
      </section>

      <ConfirmModal
        open={clearModalOpen}
        title="Clear All Local History?"
        description="This permanently deletes all saved detection records and road reports from your browser's local storage."
        confirmLabel="Clear Local History"
        onConfirm={handleClearStorage}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
};
