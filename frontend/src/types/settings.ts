export type ThemeOption = 'dark_navy' | 'charcoal_high';
export type DensityOption = 'comfortable' | 'compact';
export type PreviewModeOption = 'side_by_side' | 'split_slider';

export interface AppSettings {
  apiBaseUrl: string;
  confidenceThreshold: number;
  defaultPreviewMode: PreviewModeOption;
  theme: ThemeOption;
  density: DensityOption;
  animationsEnabled: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://127.0.0.1:8000';

export const DEFAULT_SETTINGS: AppSettings = {
  apiBaseUrl: DEFAULT_API_BASE_URL,
  confidenceThreshold: 0.5,
  defaultPreviewMode: 'side_by_side',
  theme: 'dark_navy',
  density: 'comfortable',
  animationsEnabled: true,
  reducedMotion: false,
};
