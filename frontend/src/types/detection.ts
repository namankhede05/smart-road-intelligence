export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DetectionItem {
  detectionId: number;
  objectClass: string;
  classId: number;
  confidenceScore: number; // 0 to 1
  boundingBox: BoundingBox;
}

export interface ImageDimensions {
  width: number;
  height: number;
  channels: number;
}

export interface RawDetectResponse {
  processing_status: string;
  filename: string;
  image_dimensions: ImageDimensions;
  detection_summary: {
    total_detections: number;
    detection_classes: string[];
  };
  detections: Array<{
    detection_id: number;
    bounding_box: BoundingBox;
    confidence_score: number;
    object_class: string;
    class_id: number;
  }>;
  model_info: string;
}

export interface DetectionRecord {
  id: string;
  filename: string;
  roadName?: string;
  timestamp: string; // ISO 8601
  imageDimensions: ImageDimensions;
  fileSizeBytes?: number;
  totalDetections: number;
  averageConfidence: number | null; // 0 to 100
  detections: DetectionItem[];
  modelInfo: string;
  processingStatus: 'completed' | 'failed';
  durationMs: number;
  originalImageRef: string; // Compressed JPEG data URL for browser-local persistence
  annotatedImageRef: string; // Compressed JPEG data URL for browser-local persistence
  errorMessage?: string;
}

export interface HealthResponse {
  status: string;
  model_status: string;
  pytorch_version: string;
  model_path: string;
  supported_formats: string[];
  service_ready: boolean;
  model_type: string;
}

export interface ModelInfoResponse {
  model_status: string;
  model_type?: string;
  model_path?: string;
  model_classes?: string[];
  total_classes?: number;
  input_requirements?: {
    supported_formats: string[];
    max_file_size: string;
  };
  note?: string;
  error?: string;
  solution?: string;
  current_model_path?: string;
}

export type ConnectionState = 'connected' | 'checking' | 'disconnected' | 'error';

export interface BackendConnectionStatus {
  state: ConnectionState;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  health: HealthResponse | null;
  errorMessage: string | null;
}
