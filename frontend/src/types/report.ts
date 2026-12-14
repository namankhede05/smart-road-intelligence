export type ReportSeverity = 'low' | 'medium' | 'high' | 'critical';
export type ReportStatus = 'open' | 'under_review' | 'resolved';

export interface LocationReport {
  id: string;
  roadName: string;
  areaDescription: string;
  issueDescription: string;
  severity: ReportSeverity;
  status: ReportStatus;
  reportDate: string; // YYYY-MM-DD
  notes?: string;
  supportingImageDataUrl?: string;
  supportingImageName?: string;
  linkedDetectionId?: string;
  history: string[];
  updatedAt: string;
}
