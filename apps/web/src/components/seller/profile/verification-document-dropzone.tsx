'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { Label } from '@community-marketplace/ui';

import {
  selectVerificationDocument,
  verificationDocumentHelperText,
} from '@/lib/verification-document-selection';

type VerificationDocumentDropzoneProps = {
  label: string;
  previewLabel: string;
  file?: File;
  alreadyUploaded?: boolean;
  allowPdf?: boolean;
  disabled?: boolean;
  onFileChange: (file: File | undefined) => void;
};

export function VerificationDocumentDropzone({
  label,
  previewLabel,
  file,
  alreadyUploaded = false,
  allowPdf = false,
  disabled = false,
  onFileChange,
}: VerificationDocumentDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const accept = allowPdf
    ? 'image/jpeg,image/jpg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf'
    : 'image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function applySelection(selected: File | undefined) {
    const result = selectVerificationDocument(selected, { allowPdf });
    setError(result.error);
    onFileChange(result.file ?? undefined);
    if (!result.file && inputRef.current) {
      inputRef.current.value = '';
    }
  }

  function handleFiles(fileList: FileList | null) {
    applySelection(fileList?.[0]);
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId} className="block">
        {label}
      </Label>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragging(false);
          if (disabled) return;
          handleFiles(event.dataTransfer.files);
        }}
        className={[
          'rounded-lg border border-dashed p-3 transition-colors',
          dragging
            ? 'border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent)/0.08)]'
            : 'border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-main-bg))]',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ].join(' ')}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => handleFiles(event.target.files)}
        />
        <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">{previewLabel}</p>
        <p className="mt-1 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
          {verificationDocumentHelperText(allowPdf)}
        </p>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className="mt-3 max-h-28 w-full rounded-md border border-[hsl(var(--dashboard-sidebar-border))] object-contain"
          />
        ) : file ? (
          <p className="mt-3 truncate text-xs text-[hsl(var(--dashboard-main-fg))]">{file.name}</p>
        ) : (
          <div className="mt-3 flex h-20 items-center justify-center rounded-md border border-dashed border-[hsl(var(--dashboard-sidebar-border))] text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            {alreadyUploaded ? 'Already uploaded — drop a new file to replace' : 'No file selected'}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : alreadyUploaded && !file ? (
        <p className="text-xs text-emerald-700">Already uploaded</p>
      ) : null}
    </div>
  );
}
