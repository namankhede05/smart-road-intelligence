import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BarChart2,
  Image as ImageIcon,
  ImageOff,
  Radar,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DropZone } from '../components/studio/DropZone';
import { ScanningOverlay } from '../components/studio/ScanningOverlay';
import { DetectionTable } from '../components/studio/DetectionTable';
import { ComparisonViewer } from '../components/studio/ComparisonViewer';
import { StatusBadge } from '../components/common/StatusBadge';
import { SkeletonBlock } from '../components/common/SkeletonBlock';
import {
  detectPotholes,
  detectWithVisualization,
} from '../services/detectionService';
import {
  createCompressedThumbnailDataUrl,
  readImageDimensions,
  validateRoadImage,
} from '../utils/imageUtils';
import {
  formatConfidence,
  formatDuration,
  formatFileSize,
  generateRecordId,
} from '../utils/formatters';
import { DetectionItem, DetectionRecord, ImageDimensions } from '../types/detection';

type StudioPhase = 'idle' | 'ready' | 'analyzing' | 'completed' | 'error';

export const DetectionStudioPage: React.FC = () => {
  const { settings, connection, modelInfo, addDetectionRecord, pushToast } = useApp();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [roadName, setRoadName] = useState('');
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [annotatedUrl, setAnnotatedUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<ImageDimensions | null>(null);

  const [phase, setPhase] = useState<StudioPhase>('idle');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [inferenceError, setInferenceError] = useState<string | null>(null);

  const [scanPct, setScanPct] = useState(0);
  const [scanMessage, setScanMessage] = useState('Uploading road frame...');

  const [detections, setDetections] = useState<DetectionItem[]>([]);
  const [averageConfidence, setAverageConfidence] = useState<number | null>(null);
  const [durationMs, setDurationMs] = useState<number>(0);
  const [responseModelInfo, setResponseModelInfo] = useState<string>('');
  const [processingStatusLabel, setProcessingStatusLabel] = useState<string>('');

  const replaceInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const annotatedUrlRef = useRef<string | null>(null);

  const revokeUrl = (url: string | null) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      revokeUrl(originalUrlRef.current);
      revokeUrl(annotatedUrlRef.current);
    };
  }, []);

  const handleLoadFile = async (file: File) => {
    const validation = validateRoadImage(file);
    if (!validation.valid) {
      setValidationError(validation.error || 'Invalid image file.');
      return;
    }

    abortControllerRef.current?.abort();
    revokeUrl(originalUrlRef.current);
    revokeUrl(annotatedUrlRef.current);

    const nextOriginalUrl = URL.createObjectURL(file);
    originalUrlRef.current = nextOriginalUrl;
    annotatedUrlRef.current = null;

    setValidationError(null);
    setInferenceError(null);
    setSelectedFile(file);
    setOriginalUrl(nextOriginalUrl);
    setAnnotatedUrl(null);
    setDetections([]);
    setAverageConfidence(null);
    setDurationMs(0);
    setResponseModelInfo('');
    setProcessingStatusLabel('');
    setPhase('ready');

    try {
      const dims = await readImageDimensions(nextOriginalUrl);
      setImageDims({ width: dims.width, height: dims.height, channels: 3 });
    } catch {
      setImageDims(null);
    }
  };

  const handleClearAll = () => {
    abortControllerRef.current?.abort();
    revokeUrl(originalUrlRef.current);
    revokeUrl(annotatedUrlRef.current);
    originalUrlRef.current = null;
    annotatedUrlRef.current = null;

    setSelectedFile(null);
    setRoadName('');
    setOriginalUrl(null);
    setAnnotatedUrl(null);
    setImageDims(null);
    setValidationError(null);
    setInferenceError(null);
    setDetections([]);
    setAverageConfidence(null);
    setDurationMs(0);
    setResponseModelInfo('');
    setProcessingStatusLabel('');
    setPhase('idle');
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
    setPhase(selectedFile ? 'ready' : 'idle');
    pushToast('Image analysis cancelled.', 'info');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setInferenceError(null);
    setValidationError(null);
    setPhase('analyzing');
    setScanPct(18);
    setScanMessage('Uploading image to FastAPI...');

    const progressTimer = window.setInterval(() => {
      setScanPct((prev) => {
        if (prev < 42) {
          setScanMessage('Running YOLOv8 pothole detection...');
          return prev + 8;
        }
        if (prev < 78) {
          setScanMessage('Analyzing road surface & bounding boxes...');
          return prev + 6;
        }
        if (prev < 92) {
          setScanMessage('Rendering annotated visualization...');
          return prev + 3;
        }
        return prev;
      });
    }, 280);

    const startedAt = performance.now();

    try {
      const [detectRes, vizRes] = await Promise.all([
        detectPotholes(settings.apiBaseUrl, selectedFile, controller.signal),
        detectWithVisualization(settings.apiBaseUrl, selectedFile, controller.signal),
      ]);

      window.clearInterval(progressTimer);
      setScanPct(100);
      setScanMessage('Analysis completed.');

      const totalElapsedMs = Math.round(performance.now() - startedAt);
      revokeUrl(annotatedUrlRef.current);
      const nextAnnotatedUrl = URL.createObjectURL(vizRes.blob);
      annotatedUrlRef.current = nextAnnotatedUrl;

      setAnnotatedUrl(nextAnnotatedUrl);
      setDetections(detectRes.detections);
      setAverageConfidence(detectRes.averageConfidence);
      setDurationMs(totalElapsedMs);
      setImageDims(detectRes.raw.image_dimensions);
      setResponseModelInfo(detectRes.raw.model_info);
      setProcessingStatusLabel(detectRes.raw.processing_status);
      setPhase('completed');

      // Generate compact JPEG thumbnails for localStorage persistence
      const [origThumb, annThumb] = await Promise.all([
        createCompressedThumbnailDataUrl(selectedFile),
        createCompressedThumbnailDataUrl(vizRes.blob),
      ]);

      const newRecord: DetectionRecord = {
        id: generateRecordId('DET'),
        filename: detectRes.raw.filename || selectedFile.name,
        roadName: roadName.trim() || undefined,
        timestamp: new Date().toISOString(),
        imageDimensions: detectRes.raw.image_dimensions,
        fileSizeBytes: selectedFile.size,
        totalDetections: detectRes.raw.detection_summary.total_detections,
        averageConfidence: detectRes.averageConfidence,
        detections: detectRes.detections,
        modelInfo: detectRes.raw.model_info,
        processingStatus: 'completed',
        durationMs: totalElapsedMs,
        originalImageRef: origThumb,
        annotatedImageRef: annThumb,
      };

      const saveRes = addDetectionRecord(newRecord);
      if (saveRes.trimmedImages) {
        pushToast(
          'Detection completed. Older preview thumbnails were trimmed to stay within browser storage limits.',
          'warning'
        );
      } else {
        pushToast(
          `Analysis completed: ${newRecord.totalDetections} pothole${
            newRecord.totalDetections === 1 ? '' : 's'
          } detected.`,
          'success'
        );
      }
    } catch (err) {
      window.clearInterval(progressTimer);
      if (controller.signal.aborted) {
        return;
      }

      const errorMessage =
        err instanceof Error ? err.message : 'Detection failed due to an unexpected error.';
      const totalElapsedMs = Math.round(performance.now() - startedAt);

      setInferenceError(errorMessage);
      setPhase('error');

      const origThumb = await createCompressedThumbnailDataUrl(selectedFile);
      const failedRecord: DetectionRecord = {
        id: generateRecordId('DET'),
        filename: selectedFile.name,
        roadName: roadName.trim() || undefined,
        timestamp: new Date().toISOString(),
        imageDimensions: imageDims || { width: 0, height: 0, channels: 3 },
        fileSizeBytes: selectedFile.size,
        totalDetections: 0,
        averageConfidence: null,
        detections: [],
        modelInfo: modelInfo?.model_type || 'Custom YOLOv8 Pothole Detection',
        processingStatus: 'failed',
        durationMs: totalElapsedMs,
        originalImageRef: origThumb,
        annotatedImageRef: '',
        errorMessage,
      };
      addDetectionRecord(failedRecord);
      pushToast(errorMessage, 'error');
    }
  };

  const filteredByThresholdCount = useMemo(
    () => detections.filter((d) => d.confidenceScore >= settings.confidenceThreshold).length,
    [detections, settings.confidenceThreshold]
  );

  const statusPill = (() => {
    if (phase === 'analyzing') return <StatusBadge label="Processing" tone="info" dot pulse />;
    if (phase === 'completed') return <StatusBadge label="Completed" tone="success" dot />;
    if (phase === 'error') return <StatusBadge label="Failed" tone="error" dot />;
    if (phase === 'ready') return <StatusBadge label="Ready to Analyze" tone="info" />;
    return <StatusBadge label="Idle" tone="neutral" />;
  })();

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Studio Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
              AI Detection Studio
            </h1>
            <StatusBadge
              label={
                connection.state === 'connected' ? 'FastAPI Connected' : 'Backend Disconnected'
              }
              tone={connection.state === 'connected' ? 'success' : 'warning'}
              dot
            />
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Upload a JPG, JPEG, or PNG road image to run YOLOv8 pothole inference and generate an
            annotated inspection frame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleClearAll}
            disabled={!selectedFile && phase === 'idle'}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-sm rounded bg-surface-container text-on-surface-variant font-label text-label-sm border border-outline-variant hover:text-on-surface hover:border-secondary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={!selectedFile || phase === 'analyzing'}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 transition-[transform,background-color] duration-state-change whitespace-nowrap"
          >
            <Radar className="w-4 h-4" />
            <span>{phase === 'analyzing' ? 'Analyzing Image...' : 'Analyze Image'}</span>
          </button>
        </div>
      </motion.section>

      {/* Validation Error Banner */}
      {validationError && (
        <div
          role="alert"
          className="rounded-md bg-error-container/50 border border-error/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <AlertCircle className="w-4 h-4 text-error shrink-0" />
            <span className="font-body text-body-sm text-on-error-container">
              {validationError}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="font-label text-label-sm text-on-error-container hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload Zone + Active Image Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <DropZone onFileSelected={(f) => void handleLoadFile(f)} disabled={phase === 'analyzing'} />

          <div className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-1.5">
            <label htmlFor="studio-road-segment" className="font-label text-label-sm text-on-surface">
              Road Segment Label (Optional)
            </label>
            <input
              id="studio-road-segment"
              type="text"
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              disabled={phase === 'analyzing'}
              placeholder="e.g. Oakridge Ave · Eastbound Mile 4"
              className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
            />
            <span className="font-body text-body-sm text-outline">
              Used to group real inspections by corridor in Road Analytics.
            </span>
          </div>
        </div>

        {/* Active Image Preview & Scanning Overlay */}
        <div className="theme-surface-card lg:col-span-7 rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <ImageIcon className="w-5 h-5 text-secondary shrink-0" />
              <span className="font-mono text-mono-md text-on-surface truncate">
                {selectedFile ? selectedFile.name : 'No image selected'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <span className="font-mono text-mono-sm text-outline tabular-nums">
                {selectedFile
                  ? `${imageDims ? `${imageDims.width} × ${imageDims.height} · ` : ''}${formatFileSize(
                      selectedFile.size
                    )}`
                  : '—'}
              </span>

              {selectedFile && (
                <>
                  <button
                    type="button"
                    disabled={phase === 'analyzing'}
                    onClick={() => replaceInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-secondary hover:underline disabled:opacity-40"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Replace</span>
                  </button>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleLoadFile(f);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={phase === 'analyzing'}
                    onClick={handleClearAll}
                    className="font-label text-label-sm text-outline hover:text-error transition-colors disabled:opacity-40"
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
          </header>

          <div className="relative rounded overflow-hidden border border-outline-variant bg-surface-container-lowest h-72 flex items-center justify-center">
            {originalUrl ? (
              <img
                src={originalUrl}
                alt="Road surface preview ready for YOLOv8 analysis"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-gutter-lg gap-gutter-xs">
                <ImageOff className="w-8 h-8 text-outline" />
                <p className="font-title text-title-md text-on-surface">No road image loaded</p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Drop a JPG, JPEG, or PNG frame or click Browse Image to begin.
                </p>
              </div>
            )}

            {phase === 'analyzing' && (
              <ScanningOverlay
                progressPct={scanPct}
                statusMessage={scanMessage}
                onCancel={handleCancelAnalysis}
              />
            )}
          </div>
        </div>
      </section>

      {/* Detection Results Panel */}
      <section className="flex flex-col gap-gutter-md">
        <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">Detection Results</h2>
              {statusPill}
            </div>
            <span className="font-mono text-mono-sm text-outline">
              {responseModelInfo || modelInfo?.model_type || 'Custom YOLOv8 Model'} · Filter ≥{' '}
              {Math.round(settings.confidenceThreshold * 100)}%
            </span>
          </header>

          {phase === 'analyzing' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
              <SkeletonBlock />
              <SkeletonBlock />
              <SkeletonBlock />
              <SkeletonBlock />
            </div>
          )}

          {(phase === 'idle' || phase === 'ready') && (
            <div className="rounded bg-surface-container-low border border-dashed border-outline-variant p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm">
              <BarChart2 className="w-7 h-7 text-outline" />
              <p className="font-title text-title-md text-on-surface">
                {phase === 'ready' ? 'Ready for YOLOv8 Analysis' : 'No Detection Results Yet'}
              </p>
              <p className="font-body text-body-sm text-on-surface-variant max-w-md">
                {phase === 'ready'
                  ? 'Click Analyze Image to send this frame to the FastAPI backend and inspect bounding boxes.'
                  : 'Upload a road image and click Analyze Image to inspect YOLOv8 bounding boxes and confidence scores.'}
              </p>
            </div>
          )}

          {phase === 'error' && (
            <div
              role="alert"
              className="rounded bg-error-container/40 border border-error/40 p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-gutter-xs text-error">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-title text-title-md">Detection Request Failed</span>
                </div>
                <p className="font-body text-body-sm text-on-error-container">
                  {inferenceError ||
                    'Unable to reach the FastAPI detection server. Confirm the backend is running.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/settings"
                  className="px-gutter-sm py-1.5 rounded bg-surface-container text-on-surface font-label text-label-sm border border-outline-variant"
                >
                  Check Settings
                </Link>
                <button
                  type="button"
                  onClick={() => void handleAnalyze()}
                  className="px-gutter-sm py-1.5 rounded bg-primary-container text-on-primary-container font-label text-label-sm"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {phase === 'completed' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-outline">
                    Total Potholes Detected
                  </span>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-lg text-success tabular-nums">
                      {detections.length}
                    </span>
                    {detections.length > 0 && (
                      <span className="font-mono text-mono-sm text-outline">
                        {filteredByThresholdCount} ≥{' '}
                        {Math.round(settings.confidenceThreshold * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-outline">Average Confidence</span>
                  <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {formatConfidence(averageConfidence)}
                  </span>
                </div>

                <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-outline">Round-Trip Time</span>
                  <span className="font-headline text-headline-lg text-secondary tabular-nums">
                    {formatDuration(durationMs)}
                  </span>
                </div>

                <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-outline">Processing Status</span>
                  <span className="font-headline text-headline-lg text-success capitalize">
                    {processingStatusLabel || 'Completed'}
                  </span>
                </div>
              </div>

              <DetectionTable
                detections={detections}
                imageDimensions={imageDims}
                modelInfo={responseModelInfo || 'Custom Pothole Detection Model'}
                confidenceThreshold={settings.confidenceThreshold}
              />
            </div>
          )}
        </article>

        {/* Side-by-Side / Split Comparison Viewer */}
        <ComparisonViewer
          originalUrl={originalUrl}
          annotatedUrl={annotatedUrl}
          filename={selectedFile?.name || 'road_frame.jpg'}
          defaultMode={settings.defaultPreviewMode}
        />
      </section>
    </div>
  );
};
