import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { LocationReport, ReportSeverity, ReportStatus } from '../../types/report';
import { generateRecordId } from '../../utils/formatters';
import { createCompressedThumbnailDataUrl, validateRoadImage } from '../../utils/imageUtils';

interface ReportFormModalProps {
  open: boolean;
  editingReport: LocationReport | null;
  onClose: () => void;
  onSave: (report: LocationReport) => void;
}

export const ReportFormModal: React.FC<ReportFormModalProps> = ({
  open,
  editingReport,
  onClose,
  onSave,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [roadName, setRoadName] = useState('');
  const [areaDescription, setAreaDescription] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [severity, setSeverity] = useState<ReportSeverity>('medium');
  const [status, setStatus] = useState<ReportStatus>('open');
  const [reportDate, setReportDate] = useState(todayStr);
  const [notes, setNotes] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (editingReport) {
      setRoadName(editingReport.roadName);
      setAreaDescription(editingReport.areaDescription);
      setIssueDescription(editingReport.issueDescription);
      setSeverity(editingReport.severity);
      setStatus(editingReport.status);
      setReportDate(editingReport.reportDate);
      setNotes(editingReport.notes || '');
      setImageDataUrl(editingReport.supportingImageDataUrl || '');
      setImageName(editingReport.supportingImageName || '');
    } else {
      setRoadName('');
      setAreaDescription('');
      setIssueDescription('');
      setSeverity('medium');
      setStatus('open');
      setReportDate(todayStr);
      setNotes('');
      setImageDataUrl('');
      setImageName('');
    }
  }, [open, editingReport, todayStr]);

  if (!open) return null;

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateRoadImage(file);
    if (!validation.valid) {
      setFormError(validation.error || 'Invalid image file.');
      return;
    }
    setFormError('');
    const compressed = await createCompressedThumbnailDataUrl(file, 960, 0.78);
    setImageDataUrl(compressed);
    setImageName(file.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadName.trim() || !areaDescription.trim() || !issueDescription.trim()) {
      setFormError('Please enter the road name, location description, and issue summary.');
      return;
    }

    const nowIso = new Date().toISOString();
    const stamp = `${nowIso.slice(0, 10)} ${nowIso.slice(11, 16)}`;

    const report: LocationReport = editingReport
      ? {
          ...editingReport,
          roadName: roadName.trim(),
          areaDescription: areaDescription.trim(),
          issueDescription: issueDescription.trim(),
          severity,
          status,
          reportDate,
          notes: notes.trim(),
          supportingImageDataUrl: imageDataUrl || undefined,
          supportingImageName: imageName || undefined,
          history: [...editingReport.history, `${stamp} · Report updated`],
          updatedAt: nowIso,
        }
      : {
          id: generateRecordId('RPT'),
          roadName: roadName.trim(),
          areaDescription: areaDescription.trim(),
          issueDescription: issueDescription.trim(),
          severity,
          status,
          reportDate,
          notes: notes.trim(),
          supportingImageDataUrl: imageDataUrl || undefined,
          supportingImageName: imageName || undefined,
          history: [`${stamp} · Report created in browser storage`],
          updatedAt: nowIso,
        };

    onSave(report);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-form-title"
      className="fixed inset-0 z-50 bg-scrim/75 backdrop-blur-sm flex items-center justify-center p-gutter-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between pb-gutter-sm border-b border-outline-variant">
          <h2 id="report-form-title" className="font-headline text-headline-md text-on-surface">
            {editingReport ? 'Edit Road Report' : 'Create Road Report'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report form"
            className="w-8 h-8 rounded flex items-center justify-center bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {formError && (
          <div
            role="alert"
            className="rounded bg-error-container/50 border border-error/40 px-gutter-sm py-gutter-xs text-body-sm text-on-error-container"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Road Name *</span>
              <input
                type="text"
                value={roadName}
                onChange={(e) => setRoadName(e.target.value)}
                placeholder="Enter road or street name"
                className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Location / Area *</span>
              <input
                type="text"
                value={areaDescription}
                onChange={(e) => setAreaDescription(e.target.value)}
                placeholder="Landmark, milepost, or lane"
                className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Issue Description *</span>
            <textarea
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Describe pothole depth, surface cracking, or lane hazard"
              className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Severity</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as ReportSeverity)}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ReportStatus)}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              >
                <option value="open">Open</option>
                <option value="under_review">Under Review</option>
                <option value="resolved">Resolved</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Report Date</span>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="rounded bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Field Notes (Optional)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional inspector notes or reference ID"
              className="w-full rounded bg-surface-container-lowest text-on-surface placeholder-outline border border-outline-variant px-gutter-sm py-gutter-sm font-body text-body-sm focus:border-secondary focus:ring-1 focus:ring-secondary focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">
              Supporting Road Image (Optional)
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <label className="cursor-pointer inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant hover:border-secondary/40">
                <Upload className="w-4 h-4" />
                <span>Attach Image</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
              <span className="font-mono text-mono-sm text-outline truncate max-w-[260px]">
                {imageName || 'No image attached'}
              </span>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl('');
                    setImageName('');
                  }}
                  className="font-label text-label-sm text-error hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded bg-surface-container-high text-on-surface font-label text-label-sm border border-outline-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-md py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-sm border border-primary/25 hover:bg-primary-container/90"
            >
              Save Report
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};
