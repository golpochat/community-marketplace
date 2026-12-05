'use client';

import { useEffect, useState } from 'react';

type PreviewKind = 'image' | 'pdf' | 'file';

function previewKind(url: string): PreviewKind {
  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    decoded = url;
  }

  if (/\.pdf(?:$|[?#])/i.test(decoded) || decoded.includes('application/pdf')) {
    return 'pdf';
  }
  if (/\.(jpe?g|png|webp|gif)(?:$|[?#])/i.test(decoded) || /image\/(?:jpeg|png|webp|gif)/i.test(decoded)) {
    return 'image';
  }
  return 'file';
}

export function DocumentPreview({
  label,
  url,
}: {
  label: string;
  url?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setImageLoaded(false);
  }, [url]);

  if (!url) {
    return (
      <div className="rounded-lg border border-dashed border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-sidebar-active)/0.35)] p-4 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
        Document removed or not uploaded ({label.toLowerCase()})
      </div>
    );
  }

  const kind = imageFailed ? 'file' : previewKind(url);

  return (
    <div className="rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">{label}</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          download
          className="text-xs font-medium text-blue-600 hover:underline"
        >
          Download
        </a>
      </div>
      {kind === 'image' ? (
        <div className="relative overflow-hidden rounded-md bg-[hsl(var(--dashboard-sidebar-active)/0.5)]">
          {imageLoaded ? null : (
            <div className="h-64 animate-pulse bg-[hsl(var(--dashboard-sidebar-active)/0.6)]" aria-hidden />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={label}
            className={`max-h-64 w-full object-contain ${imageLoaded ? 'block' : 'hidden'}`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
          />
        </div>
      ) : null}
      {kind === 'pdf' ? (
        <iframe
          src={url}
          title={label}
          className="h-64 w-full rounded-md border border-[hsl(var(--dashboard-sidebar-border))] bg-white"
        />
      ) : null}
      {kind === 'file' ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex text-sm text-blue-600 hover:underline"
        >
          Open document
        </a>
      ) : null}
    </div>
  );
}
