import React, { useEffect, useState } from 'react';
import { Download, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { triggerFileDownload } from '../../utils/imageUtils';
import { PreviewModeOption } from '../../types/settings';

interface ComparisonViewerProps {
  originalUrl: string | null;
  annotatedUrl: string | null;
  filename: string;
  defaultMode: PreviewModeOption;
}

export const ComparisonViewer: React.FC<ComparisonViewerProps> = ({
  originalUrl,
  annotatedUrl,
  filename,
  defaultMode,
}) => {
  const [mode, setMode] = useState<PreviewModeOption>(defaultMode);
  const [zoom, setZoom] = useState(100);
  const [splitPct, setSplitPct] = useState(50);
  const [fullscreenUrl, setFullscreenUrl] = useState<string | null>(null);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (!fullscreenUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenUrl]);

  const canSplit = Boolean(originalUrl && annotatedUrl);
  const activeFullscreenTarget = annotatedUrl || originalUrl;

  return (
    <article className="theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-on-surface">
            Original vs. Annotated Comparison
          </h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            POST /detect_with_visualization · Annotated JPEG Output
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div
            className="inline-flex rounded bg-surface-container-low border border-outline-variant p-0.5 gap-0.5"
            role="group"
            aria-label="Comparison view mode"
          >
            <button
              type="button"
              onClick={() => setMode('side_by_side')}
              className={`px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors ${
                mode === 'side_by_side'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Side-by-Side
            </button>
            <button
              type="button"
              disabled={!canSplit}
              onClick={() => setMode('split_slider')}
              className={`px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === 'split_slider'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Split Slider
            </button>
          </div>

          <div className="inline-flex items-center rounded bg-surface-container-low border border-outline-variant px-2 py-1 gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(100, z - 25))}
              aria-label="Zoom out"
              className="text-on-surface-variant hover:text-on-surface"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums min-w-[40px] text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(250, z + 25))}
              aria-label="Zoom in"
              className="text-on-surface-variant hover:text-on-surface"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(100)}
              className="font-label text-label-sm text-secondary hover:underline pl-1 border-l border-outline-variant"
            >
              Fit
            </button>
          </div>

          <button
            type="button"
            disabled={!activeFullscreenTarget}
            onClick={() => activeFullscreenTarget && setFullscreenUrl(activeFullscreenTarget)}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-surface-container-high border border-outline-variant font-label text-label-sm text-on-surface hover:border-secondary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Full Screen</span>
          </button>
        </div>
      </header>

      {mode === 'side_by_side' || !canSplit ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-outline">Original Frame</span>
            <div className="rounded overflow-auto border border-outline-variant bg-surface-container-lowest h-72 flex items-center justify-center">
              {originalUrl ? (
                <img
                  src={originalUrl}
                  alt="Original uploaded road frame"
                  style={{ transform: `scale(${zoom / 100})` }}
                  className="max-w-full max-h-full object-contain transition-transform duration-150 origin-center"
                />
              ) : (
                <span className="font-body text-body-sm text-outline">No original image loaded</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-success">
              Annotated Output (Green Boxes)
            </span>
            <div className="rounded overflow-auto border border-success/40 bg-surface-container-lowest h-72 flex items-center justify-center">
              {annotatedUrl ? (
                <img
                  src={annotatedUrl}
                  alt="Annotated road frame returned by YOLOv8"
                  style={{ transform: `scale(${zoom / 100})` }}
                  className="max-w-full max-h-full object-contain transition-transform duration-150 origin-center"
                />
              ) : (
                <span className="font-body text-body-sm text-outline">
                  Run image analysis to generate annotated output
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-sm">
          <div className="relative rounded overflow-hidden border border-outline-variant bg-surface-container-lowest h-80 select-none flex items-center justify-center">
            <img
              src={originalUrl!}
              alt="Original road frame"
              style={{ transform: `scale(${zoom / 100})` }}
              className="w-full h-full object-contain transition-transform duration-150"
            />
            <div
              className="absolute inset-0 overflow-hidden flex items-center justify-center"
              style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}
            >
              <img
                src={annotatedUrl!}
                alt="Annotated road frame"
                style={{ transform: `scale(${zoom / 100})` }}
                className="w-full h-full object-contain transition-transform duration-150"
              />
            </div>
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-secondary shadow-[0_0_8px_#4CD7F6]"
              style={{ left: `${splitPct}%` }}
            />
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-surface-dim/80 border border-outline-variant font-label text-label-sm text-on-surface">
              Original
            </span>
            <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-surface-dim/80 border border-success/40 font-label text-label-sm text-success">
              Annotated
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={splitPct}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label="Comparison split slider"
            className="w-full accent-secondary cursor-pointer"
          />
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        <button
          type="button"
          disabled={!originalUrl}
          onClick={() => originalUrl && triggerFileDownload(originalUrl, filename || 'original_road.jpg')}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-lg border border-outline-variant hover:border-secondary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
        >
          <Download className="w-4 h-4" />
          <span>Download Original Image</span>
        </button>

        <button
          type="button"
          disabled={!annotatedUrl}
          onClick={() =>
            annotatedUrl &&
            triggerFileDownload(annotatedUrl, `annotated_${filename || 'road_detection.jpg'}`)
          }
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg border border-primary/25 hover:bg-primary-container/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
        >
          <Download className="w-4 h-4" />
          <span>Download Annotated Image</span>
        </button>
      </footer>

      {/* Fullscreen Modal */}
      {fullscreenUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen frame preview"
          className="fixed inset-0 z-50 bg-scrim/85 backdrop-blur-sm flex items-center justify-center p-gutter-lg"
          onClick={() => setFullscreenUrl(null)}
        >
          <div
            className="w-full max-w-6xl rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between">
              <span className="font-headline text-headline-md text-on-surface">
                Full-Screen Frame Preview · {filename}
              </span>
              <button
                type="button"
                onClick={() => setFullscreenUrl(null)}
                aria-label="Close full-screen preview"
                className="w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high"
              >
                <X className="w-5 h-5" />
              </button>
            </header>
            <div className="rounded overflow-hidden border border-outline-variant bg-surface-container-lowest flex items-center justify-center">
              <img
                src={fullscreenUrl}
                alt="Full-screen road inspection preview"
                className="w-full max-h-[78vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
