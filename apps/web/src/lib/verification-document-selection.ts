import { normalizeUploadContentType } from '@community-marketplace/validation';

export const MAX_VERIFICATION_DOCUMENT_BYTES = 5 * 1024 * 1024;

const IMAGE_CONTENT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ADDRESS_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export type VerificationDocumentSelectionResult = {
  file: File | null;
  error: string | null;
};

export function resolveVerificationContentType(file: Pick<File, 'type' | 'name'>): string {
  return normalizeUploadContentType(file.type, file.name);
}

/** Validate a single verification document with user-facing error copy. */
export function selectVerificationDocument(
  selected: File | null | undefined,
  options: { allowPdf?: boolean } = {},
): VerificationDocumentSelectionResult {
  if (!selected) {
    return { file: null, error: null };
  }

  const contentType = resolveVerificationContentType(selected);
  const allowed = options.allowPdf ? ADDRESS_CONTENT_TYPES : IMAGE_CONTENT_TYPES;

  if (!contentType || !allowed.has(contentType)) {
    return {
      file: null,
      error: options.allowPdf
        ? `"${selected.name}" is not supported. Use JPEG, PNG, WebP, or PDF.`
        : `"${selected.name}" is not supported. Use JPEG, PNG, or WebP.`,
    };
  }

  if (selected.size === 0) {
    return {
      file: null,
      error: `"${selected.name}" looks empty. Choose another file.`,
    };
  }

  if (selected.size > MAX_VERIFICATION_DOCUMENT_BYTES) {
    return {
      file: null,
      error: `"${selected.name}" is too large. Max size is 5 MB.`,
    };
  }

  return { file: selected, error: null };
}

export function verificationDocumentHelperText(allowPdf: boolean): string {
  return allowPdf
    ? 'Drag and drop or browse. JPEG, PNG, WebP, or PDF. Max 5 MB.'
    : 'Drag and drop or browse. JPEG, PNG, or WebP. Max 5 MB.';
}
