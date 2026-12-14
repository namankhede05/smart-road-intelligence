export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRoadImage(file: File | null | undefined): ImageValidationResult {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ACCEPTED_MIME_TYPES.includes(file.type.toLowerCase());

  if (!hasValidExtension && !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported format for "${file.name}". Please upload a JPG, JPEG, or PNG image.`,
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the 25 MB maximum upload limit.`,
    };
  }

  return { valid: true };
}

export function readImageDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error('Could not read image dimensions.'));
    };
    img.src = src;
  });
}

/**
 * Generates a compact JPEG data URL for browser localStorage persistence
 * without exceeding storage quotas on high-resolution uploads.
 */
export function createCompressedThumbnailDataUrl(
  source: Blob | File,
  maxWidth = 960,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(source);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve('');
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve('');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('');
    };

    img.src = objectUrl;
  });
}

export function triggerFileDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
