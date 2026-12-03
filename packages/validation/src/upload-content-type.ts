const EXTENSION_TO_CONTENT_TYPE: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

/**
 * Normalize browser MIME quirks before schema checks.
 * Maps `image/jpg` → `image/jpeg` and falls back to the file extension when type is empty.
 */
export function normalizeUploadContentType(
  contentType: string | null | undefined,
  fileName?: string | null,
): string {
  const raw = (contentType ?? '').trim().toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (raw) return raw;

  const ext = (fileName ?? '').trim().toLowerCase().split('.').pop() ?? '';
  return EXTENSION_TO_CONTENT_TYPE[ext] ?? '';
}
