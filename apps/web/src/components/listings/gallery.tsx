'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { ListingImage } from '@community-marketplace/types';
import type { ListingImageVariant } from '@/lib/listing-image-url';
import { cn, BrandMediaImage } from '@community-marketplace/ui';
import { Check, ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';

import { ListingMediaImage } from '@/components/listings/listing-media-image';

interface GalleryImageProps {
  image: ListingImage;
  alt: string;
  variant: ListingImageVariant;
  fit?: 'cover' | 'contain';
  className?: string;
}

function GalleryImage({
  image,
  alt,
  variant,
  fit = 'cover',
  className,
}: GalleryImageProps) {
  return (
    <ListingMediaImage
      image={image}
      variant={variant}
      alt={alt}
      fit={fit}
      className={cn('h-full w-full', className)}
    />
  );
}

interface AspectMediaFrameProps {
  children: React.ReactNode;
  className?: string;
}

function AspectMediaFrame({ children, className }: AspectMediaFrameProps) {
  return (
    <div className={cn('relative aspect-video w-full overflow-hidden bg-muted', className)}>
      {children}
    </div>
  );
}

interface GalleryLightboxProps {
  images: ListingImage[];
  title: string;
  activeIndex: number;
  open: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

function GalleryLightbox({
  images,
  title,
  activeIndex,
  open,
  onClose,
  onIndexChange,
}: GalleryLightboxProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef(1);
  const panStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const swipeStartX = useRef<number | null>(null);
  const lastTapAt = useRef(0);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const goNext = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    onIndexChange((activeIndex + 1) % images.length);
  }, [activeIndex, images.length, onIndexChange, resetZoom]);

  const goPrev = useCallback(() => {
    if (images.length <= 1) return;
    resetZoom();
    onIndexChange((activeIndex - 1 + images.length) % images.length);
  }, [activeIndex, images.length, onIndexChange, resetZoom]);

  const zoomBy = useCallback((delta: number) => {
    setScale((prev) => {
      const next = Math.min(3, Math.max(1, Math.round((prev + delta) * 10) / 10));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const toggleZoomAt = useCallback(() => {
    setScale((prev) => {
      if (prev > 1) {
        setOffset({ x: 0, y: 0 });
        return 1;
      }
      return 2;
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight' && scale <= 1) goNext();
      if (event.key === 'ArrowLeft' && scale <= 1) goPrev();
      if (event.key === '+' || event.key === '=') zoomBy(0.5);
      if (event.key === '-') zoomBy(-0.5);
    }
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, goNext, goPrev, scale, zoomBy]);

  useEffect(() => {
    if (!open) {
      resetZoom();
      swipeStartX.current = null;
      pinchStartDist.current = null;
      panStart.current = null;
    }
  }, [open, resetZoom]);

  useEffect(() => {
    resetZoom();
  }, [activeIndex, resetZoom]);

  if (!open || typeof document === 'undefined') return null;

  const active = images[activeIndex];

  function touchDistance(a: React.Touch, b: React.Touch) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      pinchStartDist.current = touchDistance(e.touches[0]!, e.touches[1]!);
      pinchStartScale.current = scale;
      swipeStartX.current = null;
      panStart.current = null;
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0]!;
      if (scale > 1) {
        panStart.current = { x: t.clientX, y: t.clientY, ox: offset.x, oy: offset.y };
        swipeStartX.current = null;
      } else {
        swipeStartX.current = t.clientX;
        panStart.current = null;
      }
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchStartDist.current) {
      e.preventDefault();
      const dist = touchDistance(e.touches[0]!, e.touches[1]!);
      const next = Math.min(
        3,
        Math.max(1, pinchStartScale.current * (dist / pinchStartDist.current)),
      );
      setScale(next);
      if (next === 1) setOffset({ x: 0, y: 0 });
      return;
    }
    if (e.touches.length === 1 && panStart.current && scale > 1) {
      const t = e.touches[0]!;
      setOffset({
        x: panStart.current.ox + (t.clientX - panStart.current.x),
        y: panStart.current.oy + (t.clientY - panStart.current.y),
      });
    }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (e.touches.length === 0) {
      pinchStartDist.current = null;
      panStart.current = null;
    }
    if (scale > 1) {
      swipeStartX.current = null;
      return;
    }
    if (swipeStartX.current == null || images.length <= 1) {
      swipeStartX.current = null;
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? swipeStartX.current;
    const diff = swipeStartX.current - endX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    swipeStartX.current = null;
  }

  function handleImageClick() {
    const now = Date.now();
    if (now - lastTapAt.current < 300) {
      toggleZoomAt();
      lastTapAt.current = 0;
      return;
    }
    lastTapAt.current = now;
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col bg-black/95">
      <div className="flex items-center justify-between gap-2 px-4 py-3 text-white">
        <p className="min-w-0 truncate text-sm font-medium">
          {title} · {activeIndex + 1} / {images.length}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => zoomBy(-0.5)}
            disabled={scale <= 1}
            className="rounded-full p-2 hover:bg-white/10 disabled:opacity-40"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.5)}
            disabled={scale >= 3}
            className="rounded-full p-2 hover:bg-white/10 disabled:opacity-40"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 hover:bg-white/10"
            aria-label="Close gallery"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="relative flex flex-1 touch-none items-center justify-center overflow-hidden px-2 pb-2 sm:px-4 sm:pb-4"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {images.length > 1 && scale <= 1 && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-2 z-10 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 md:left-4"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        {active && (
          <button
            type="button"
            className="relative flex h-full max-h-full w-full max-w-5xl cursor-zoom-in items-center justify-center"
            onClick={handleImageClick}
            aria-label={scale > 1 ? 'Double-tap or click to zoom out' : 'Double-tap or click to zoom in'}
          >
            <div
              className="max-h-full max-w-full transition-transform duration-150 ease-out"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              }}
            >
              <ListingMediaImage
                image={active}
                alt={title}
                variant="full"
                fit="contain"
                className="max-h-[min(70vh,720px)] w-auto max-w-full object-contain"
              />
            </div>
          </button>
        )}

        {images.length > 1 && scale <= 1 && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-2 z-10 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 md:right-4"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      <p className="px-4 pb-2 text-center text-xs text-white/70">
        Pinch or use + / − to zoom · double-tap to toggle
      </p>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-4">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => onIndexChange(idx)}
              className={cn(
                'relative aspect-video w-20 shrink-0 overflow-hidden rounded-md border-2',
                idx === activeIndex ? 'border-white' : 'border-transparent opacity-70',
              )}
              aria-label={`View image ${idx + 1}`}
            >
              <GalleryImage image={img} alt="" variant="thumb" fit="cover" />
              {idx === activeIndex && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Check className="h-4 w-4 text-white" aria-hidden />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

interface GalleryProps {
  images: ListingImage[];
  title: string;
}

export function Gallery({ images, title }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const slides = images.length > 0 ? images : [];

  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((i) => (i + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((i) => (i - 1 + slides.length) % slides.length);
  }, [slides.length]);

  function handleTouchStart(e: React.TouchEvent) {
    setTouchStart(e.touches[0]?.clientX ?? null);
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStart == null) return;
    const diff = touchStart - (e.changedTouches[0]?.clientX ?? touchStart);
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    setTouchStart(null);
  }

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  if (slides.length === 0) {
    return (
      <AspectMediaFrame className="rounded-xl">
        <BrandMediaImage
          src={null}
          alt={`${title} — no photos`}
          rounded="lg"
          fit="contain"
          className="h-full w-full"
        />
      </AspectMediaFrame>
    );
  }

  const active = slides[activeIndex]!;

  return (
    <>
      <div className="space-y-3">
        <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <AspectMediaFrame className="group cursor-zoom-in rounded-xl">
            <button
              type="button"
              className="absolute inset-0 z-0"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open fullscreen gallery"
            >
              <GalleryImage
                image={active}
                alt={title}
                variant="card"
                fit="contain"
                className="absolute inset-0"
              />
            </button>
            <span className="pointer-events-none absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-xs text-white md:opacity-0 md:transition-opacity md:group-hover:opacity-100">
              <ZoomIn className="h-3.5 w-3.5" aria-hidden />
              View all
            </span>
            {slides.length > 1 && (
              <>
                <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-black/55 px-2 py-1 text-xs text-white">
                  {activeIndex + 1} / {slides.length}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </AspectMediaFrame>
        </div>

        {slides.length > 1 && (
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1">
            {slides.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'relative aspect-video w-20 shrink-0 overflow-hidden rounded-md border-2 sm:w-24',
                  idx === activeIndex ? 'border-primary' : 'border-transparent',
                )}
                aria-label={`View image ${idx + 1}`}
                aria-current={idx === activeIndex}
              >
                <GalleryImage
                  image={img}
                  alt=""
                  variant="thumb"
                  fit="cover"
                  className="absolute inset-0"
                />
                {idx === activeIndex && (
                  <span className="absolute inset-0 flex items-center justify-center bg-primary/20">
                    <Check className="h-4 w-4 text-primary" aria-hidden />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <GalleryLightbox
        images={slides}
        title={title}
        activeIndex={activeIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setActiveIndex}
      />
    </>
  );
}
