import React, { useRef, useState } from 'react';
import { CloudUpload, FolderOpen } from 'lucide-react';

interface DropZoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFileSelected, disabled = false }) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      onFileSelected(droppedFile);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`theme-surface-card rounded-md bg-surface-container/90 backdrop-blur-md border border-dashed p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-md transition-colors duration-state-change ${
        dragging
          ? 'border-secondary bg-surface-container-high/70'
          : 'border-secondary/50 hover:border-secondary'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <div className="w-14 h-14 rounded-full bg-primary-container/20 border border-primary/30 flex items-center justify-center">
        <CloudUpload className="w-7 h-7 text-secondary" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-md text-on-surface">Drop road image here</h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          Upload dashcam, drone, or street-level road frames for inspection
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-lg border border-outline-variant hover:border-secondary/40 transition-colors duration-state-change"
        >
          <FolderOpen className="w-4 h-4" aria-hidden="true" />
          <span>Browse Image</span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Browse road image"
        />
      </div>

      <span className="font-mono text-mono-sm text-outline">
        Supported: JPG, JPEG, PNG · Maximum 25 MB
      </span>
    </div>
  );
};
