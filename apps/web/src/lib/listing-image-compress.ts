import { MAX_UPLOAD_FILE_BYTES } from '@community-marketplace/config/constants';

const MAX_EDGE_PX = 2048;
const MIN_QUALITY = 0.45;
const QUALITY_STEP = 0.08;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the image file.'));
    };
    img.src = url;
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to compress the image.'));
      },
      'image/jpeg',
      quality,
    );
  });
}

function drawScaled(
  img: HTMLImageElement,
  maxEdge: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const longest = Math.max(img.width, img.height);
  const scale = longest > maxEdge ? maxEdge / longest : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process the image in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, width, height };
}

/**
 * Shrink / re-encode a listing photo so it fits under the upload cap.
 * Returns the original file when it already fits.
 */
export async function compressListingImageFile(
  file: File,
  maxBytes = MAX_UPLOAD_FILE_BYTES,
): Promise<File> {
  if (file.size <= maxBytes) return file;
  if (!file.type.startsWith('image/')) return file;

  const img = await loadImageFromFile(file);
  let maxEdge = MAX_EDGE_PX;
  let quality = 0.85;
  let best: Blob | null = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { canvas } = drawScaled(img, maxEdge);
    const blob = await canvasToJpegBlob(canvas, quality);
    best = blob;
    if (blob.size <= maxBytes) break;

    if (quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality - QUALITY_STEP);
    } else {
      maxEdge = Math.max(720, Math.round(maxEdge * 0.82));
      quality = 0.72;
    }
  }

  if (!best || best.size > maxBytes) {
    throw new Error(`Could not shrink "${file.name}" under the upload limit.`);
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'listing-photo';
  return new File([best], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

export interface PreparedListingPhotos {
  files: File[];
  compressedNames: string[];
  failedNames: string[];
}

/** Compress oversized images; leave small ones untouched. */
export async function prepareListingPhotoFiles(files: File[]): Promise<PreparedListingPhotos> {
  const prepared: File[] = [];
  const compressedNames: string[] = [];
  const failedNames: string[] = [];

  for (const file of files) {
    if (file.size <= MAX_UPLOAD_FILE_BYTES) {
      prepared.push(file);
      continue;
    }
    try {
      const next = await compressListingImageFile(file);
      prepared.push(next);
      compressedNames.push(file.name);
    } catch {
      failedNames.push(file.name);
    }
  }

  return { files: prepared, compressedNames, failedNames };
}
