import {
  DetectionItem,
  HealthResponse,
  ModelInfoResponse,
  RawDetectResponse,
} from '../types/detection';
import { normalizeBaseUrl, requestBlob, requestJson } from './apiClient';

export async function fetchHealth(
  baseUrl: string,
  signal?: AbortSignal
): Promise<{ health: HealthResponse; latencyMs: number }> {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  const { data, latencyMs } = await requestJson<HealthResponse>(`${cleanUrl}/health`, {
    method: 'GET',
    timeoutMs: 6000,
    signal,
  });
  return { health: data, latencyMs };
}

export async function fetchModelInfo(
  baseUrl: string,
  signal?: AbortSignal
): Promise<ModelInfoResponse> {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  const { data } = await requestJson<ModelInfoResponse>(`${cleanUrl}/model_info`, {
    method: 'GET',
    timeoutMs: 6000,
    signal,
  });
  return data;
}

export interface DetectResult {
  raw: RawDetectResponse;
  detections: DetectionItem[];
  averageConfidence: number | null;
  latencyMs: number;
}

export async function detectPotholes(
  baseUrl: string,
  file: File,
  signal?: AbortSignal
): Promise<DetectResult> {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  const formData = new FormData();
  formData.append('file', file);

  const { data, latencyMs } = await requestJson<RawDetectResponse>(`${cleanUrl}/detect`, {
    method: 'POST',
    body: formData,
    timeoutMs: 60000,
    signal,
  });

  const detections: DetectionItem[] = (data.detections || []).map((item) => ({
    detectionId: item.detection_id,
    objectClass: item.object_class,
    classId: item.class_id,
    confidenceScore: item.confidence_score,
    boundingBox: item.bounding_box,
  }));

  const averageConfidence =
    detections.length > 0
      ? Number(
          (
            (detections.reduce((sum, d) => sum + d.confidenceScore, 0) / detections.length) *
            100
          ).toFixed(1)
        )
      : null;

  return {
    raw: data,
    detections,
    averageConfidence,
    latencyMs,
  };
}

export async function detectWithVisualization(
  baseUrl: string,
  file: File,
  signal?: AbortSignal
): Promise<{ blob: Blob; latencyMs: number }> {
  const cleanUrl = normalizeBaseUrl(baseUrl);
  const formData = new FormData();
  formData.append('file', file);

  return requestBlob(`${cleanUrl}/detect_with_visualization`, {
    method: 'POST',
    body: formData,
    timeoutMs: 60000,
    signal,
  });
}
