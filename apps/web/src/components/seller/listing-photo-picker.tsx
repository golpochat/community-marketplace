'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from '@community-marketplace/ui';
import { cn } from '@community-marketplace/ui';

const LISTING_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';

interface ListingPhotoPickerProps {
  id: string;
  disabled?: boolean;
  atCapacity?: boolean;
  helperText: string;
  notice?: string | null;
  onFiles: (files: File[]) => void;
}

function clipboardImageFiles(data: DataTransfer | null): File[] {
  if (!data) return [];

  const fromFiles = Array.from(data.files).filter((file) =>
    file.type.startsWith('image/'),
  );
  if (fromFiles.length > 0) return fromFiles;

  // Screenshots / “Copy image” often land in items, not files.
  const fromItems: File[] = [];
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue;
    const file = item.getAsFile();
    if (!file) continue;
    if (file.name && file.name !== 'image.png' && file.name !== 'blob') {
      fromItems.push(file);
      continue;
    }
    const ext = item.type.split('/')[1] || 'png';
    fromItems.push(
      new File([file], `pasted-image.${ext}`, {
        type: item.type || file.type || 'image/png',
        lastModified: Date.now(),
      }),
    );
  }
  return fromItems;
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const field = target.closest('input, textarea, select, [contenteditable="true"]');
  if (!(field instanceof HTMLElement)) return false;
  // Hidden file inputs keep focus after “Choose photos” — still allow image paste.
  if (field instanceof HTMLInputElement && field.type === 'file') return false;
  return true;
}

export function ListingPhotoPicker({
  id,
  disabled = false,
  atCapacity = false,
  helperText,
  notice,
  onFiles,
}: ListingPhotoPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const onFilesRef = useRef(onFiles);
  const blockedRef = useRef(disabled || atCapacity);
  const dragDepth = useRef(0);
  const [dragOver, setDragOver] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  onFilesRef.current = onFiles;
  blockedRef.current = disabled || atCapacity;

  useEffect(() => {
    const coarse =
      window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (coarse) {
      setShowCamera(true);
      return;
    }
    if (!navigator.mediaDevices?.enumerateDevices) return;
    let cancelled = false;
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        if (!cancelled) {
          setShowCamera(devices.some((device) => device.kind === 'videoinput'));
        }
      })
      .catch(() => {
        if (!cancelled) setShowCamera(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      if (isTextEntryTarget(event.target)) return;
      const files = clipboardImageFiles(event.clipboardData);
      if (files.length === 0 || blockedRef.current) return;
      event.preventDefault();
      onFilesRef.current(files);
    }

    function blockBrowserFileOpen(event: DragEvent) {
      if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
      }
    }

    window.addEventListener('paste', onPaste);
    window.addEventListener('dragover', blockBrowserFileOpen);
    window.addEventListener('drop', blockBrowserFileOpen);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('dragover', blockBrowserFileOpen);
      window.removeEventListener('drop', blockBrowserFileOpen);
    };
  }, []);

  function addFromList(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (files.length === 0 || blockedRef.current) return;
    onFilesRef.current(files);
  }

  const blocked = disabled || atCapacity;

  return (
    <div className="space-y-2">
      <div
        tabIndex={blocked ? -1 : 0}
        onPaste={(event) => {
          if (blocked) return;
          const files = clipboardImageFiles(event.clipboardData);
          if (files.length === 0) return;
          event.preventDefault();
          onFilesRef.current(files);
        }}
        onDragEnter={(event) => {
          if (!event.dataTransfer?.types.includes('Files')) return;
          event.preventDefault();
          dragDepth.current += 1;
          if (!blocked) setDragOver(true);
        }}
        onDragOver={(event) => {
          if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setDragOver(false);
          addFromList(event.dataTransfer.files);
        }}
        className={cn(
          'rounded-lg border border-dashed border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.25)] px-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--dashboard-accent))]',
          dragOver && 'border-[hsl(var(--dashboard-accent))] bg-[hsl(var(--dashboard-accent)/0.12)]',
          blocked && 'opacity-60',
        )}
      >
        <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
          {atCapacity ? 'Photo limit reached' : 'Drop photos here'}
        </p>
        <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
          {atCapacity
            ? 'Remove a photo below to add another.'
            : 'Paste a copied image here (Ctrl+V / ⌘V), or use the buttons below.'}
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            className="h-11"
            disabled={blocked}
            onClick={() => fileRef.current?.click()}
          >
            Choose photos
          </Button>
          {showCamera ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={blocked}
              onClick={() => cameraRef.current?.click()}
            >
              Take a photo
            </Button>
          ) : null}
        </div>
        {showCamera && !atCapacity ? (
          <p className="mt-3 text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            Take a photo opens the camera. Each tap adds one picture, so tap again to add more.
          </p>
        ) : null}
      </div>
      <input
        id={id}
        ref={fileRef}
        type="file"
        accept={LISTING_IMAGE_ACCEPT}
        multiple
        disabled={blocked}
        className="sr-only"
        onChange={(event) => {
          addFromList(event.target.files);
          event.target.value = '';
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={blocked}
        className="sr-only"
        aria-label="Take a photo"
        onChange={(event) => {
          addFromList(event.target.files);
          event.target.value = '';
        }}
      />
      <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">{helperText}</p>
      {notice ? (
        <p className="text-sm text-amber-800" role="alert">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
