"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PropertyStatusPill } from "@/components/properties/PropertyStatus";

/* ================= SHARED FULLSCREEN ZOOM LIGHTBOX ================= */
function PropertyLightbox({ images, activeIndex, onClose, onSelectIndex, title }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const touchStartXRef = useRef(null);
  const wheelLockRef = useRef(0);

  const total = images.length;
  const currentSrc = images[activeIndex] || images[0];

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    resetZoom();
    onSelectIndex((activeIndex - 1 + total) % total);
  }, [activeIndex, total, onSelectIndex, resetZoom]);

  const goNext = useCallback(() => {
    resetZoom();
    onSelectIndex((activeIndex + 1) % total);
  }, [activeIndex, total, onSelectIndex, resetZoom]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(3, Number((z + 0.75).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.75).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const toggleImageZoom = () => {
    if (zoom > 1) {
      resetZoom();
    } else {
      setZoom(2);
    }
  };

  // Lock body scroll & keyboard navigation
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, goNext, goPrev, handleZoomIn, handleZoomOut]);

  // Mouse wheel / trackpad swipe to navigate photos when not zoomed (or zoom with Ctrl)
  const handleWheel = (e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      if (e.deltaY < 0) handleZoomIn();
      else handleZoomOut();
      return;
    }
    if (zoom > 1 || total <= 1) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 260) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 18) return;
    wheelLockRef.current = now;
    if (delta > 0) goNext();
    else goPrev();
  };

  // Touch swipe for mobile
  const handleTouchStart = (e) => {
    if (zoom > 1 || e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (zoom > 1 || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 45 && total > 1) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  // Drag to pan when zoomed in
  const handleMouseDown = (e) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!isDragging || zoom <= 1) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#080808]/95 backdrop-blur-md flex flex-col select-none"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Top Luxury Toolbar */}
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10 bg-[#080808]/80 z-20">
        <div className="flex items-center gap-4 min-w-0">
          <span className="text-[#B6A17E] text-[11px] uppercase tracking-[0.35em] font-semibold shrink-0">
            {activeIndex + 1} / {total}
          </span>
          <span className="hidden sm:inline text-white/70 text-xs font-serif truncate">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="p-2.5 border border-white/15 text-white/80 hover:border-[#B6A17E] hover:text-[#B6A17E] disabled:opacity-30 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[10px] tracking-widest text-white/60 min-w-[42px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 3}
            aria-label="Zoom in"
            className="p-2.5 border border-white/15 text-white/80 hover:border-[#B6A17E] hover:text-[#B6A17E] disabled:opacity-30 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom"
              className="p-2.5 border border-white/15 text-white/80 hover:border-[#B6A17E] hover:text-[#B6A17E] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="ml-2 p-2.5 border border-white/20 text-white hover:border-[#B6A17E] hover:bg-[#B6A17E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden px-4 sm:px-16 py-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 z-20 p-3 sm:p-4 bg-[#101010]/80 border border-white/15 text-white hover:border-[#B6A17E] hover:text-[#B6A17E] transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          className={`max-w-full max-h-full flex items-center justify-center ${
            zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
          }`}
          onMouseDown={handleMouseDown}
          onClick={(e) => {
            e.stopPropagation();
            if (!isDragging) toggleImageZoom();
          }}
        >
          <img
            src={currentSrc}
            alt={`${title} - ${activeIndex + 1}`}
            draggable={false}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transition: isDragging ? "none" : "transform 220ms ease-out",
            }}
            className="max-h-[72vh] max-w-[88vw] object-contain shadow-2xl"
          />
        </div>

        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 z-20 p-3 sm:p-4 bg-[#101010]/80 border border-white/15 text-white hover:border-[#B6A17E] hover:text-[#B6A17E] transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {total > 1 && (
        <div className="px-4 sm:px-8 py-4 border-t border-white/10 bg-[#080808]/90 z-20">
          <div className="flex items-center gap-2.5 overflow-x-auto justify-start sm:justify-center pb-1">
            {images.map((img, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => {
                    resetZoom();
                    onSelectIndex(idx);
                  }}
                  className={`relative w-16 h-12 sm:w-20 sm:h-14 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                    isActive
                      ? "border-[#B6A17E] opacity-100 scale-105"
                      : "border-white/15 opacity-45 hover:opacity-80"
                  }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= HERO AUTO-CAROUSEL + LIGHTBOX ================= */
export function PropertyHeroCarousel({
  images = [],
  title,
  prestation,
  category,
  availabilityStatus,
  address,
  city = "Marrakech",
  isUnavailable = false,
}) {
  const safeImages = images.length > 0 ? images : ["/hero-desktop.webp"];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const touchStartXRef = useRef(null);

  const total = safeImages.length;

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Automatic carousel swipe every 4.5s (pauses on hover or while lightbox is open)
  useEffect(() => {
    if (total <= 1 || isPaused || lightboxIndex !== null) return;
    const timer = setInterval(goNext, 4500);
    return () => clearInterval(timer);
  }, [total, isPaused, lightboxIndex, goNext]);

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || total <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  return (
    <>
      <section
        className="relative h-[85vh] overflow-hidden bg-[#080808] group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Crossfading Carousel Slides */}
        {safeImages.map((src, idx) => {
          const isActive = idx === currentIndex;
          return (
            <img
              key={`${src}-${idx}`}
              src={src}
              alt={`${title} - ${idx + 1}`}
              onClick={() => setLightboxIndex(currentIndex)}
              className={`absolute inset-0 w-full h-full object-cover cursor-zoom-in transition-all duration-1000 ease-out ${
                isUnavailable ? "grayscale" : "grayscale-[0.15]"
              } ${
                isActive
                  ? "opacity-100 scale-100 z-[1]"
                  : "opacity-0 scale-105 pointer-events-none z-0"
              }`}
            />
          );
        })}

        {/* Luxury Gradient Overlay */}
        <div className="absolute inset-0 z-[2] pointer-events-none bg-gradient-to-t from-black via-black/20 to-black/35" />

        {/* Prev / Next Arrows */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Previous slide"
              className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-[4] p-3 sm:p-4 bg-black/45 hover:bg-[#B6A17E] border border-white/20 text-white transition-all duration-300 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Next slide"
              className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-[4] p-3 sm:p-4 bg-black/45 hover:bg-[#B6A17E] border border-white/20 text-white transition-all duration-300 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Title, Badges & Carousel Controls */}
        <div className="absolute bottom-14 sm:bottom-20 left-0 right-0 z-[3] pointer-events-none">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-4">
                <Badge className="bg-warm-brown text-white text-[10px] tracking-[0.4em] uppercase rounded-none px-6 py-2 border-none">
                  {prestation === "sale" ? "For Sale" : "For Rent / Airbnb"}
                </Badge>
                <PropertyStatusPill status={availabilityStatus} />
                <span className="text-white/70 text-[10px] tracking-[0.4em] uppercase font-medium">
                  /{category}
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-serif text-white max-w-4xl leading-tight">
                {title}
              </h1>
              <div className="flex items-center text-warm-brown text-sm tracking-[0.3em] font-medium uppercase">
                <MapPin className="w-4 h-4 mr-3 shrink-0" />
                <span>
                  {address ? `${address}, ` : ""}
                  {city || "Marrakech"}, MOROCCO
                </span>
              </div>
            </div>

            {/* Slide Indicator + Expand Gallery Button */}
            <div className="pointer-events-auto flex flex-col items-start md:items-end gap-4 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxIndex(currentIndex)}
                className="inline-flex items-center gap-2.5 px-5 py-3 bg-black/60 hover:bg-[#B6A17E] border border-white/20 hover:border-[#B6A17E] text-white text-[10px] uppercase tracking-[0.3em] font-semibold transition-all cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>
                  {currentIndex + 1} / {total}
                </span>
              </button>

              {total > 1 && (
                <div className="flex items-center gap-2">
                  {safeImages.slice(0, 12).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Go to photo ${idx + 1}`}
                      className={`h-1 transition-all duration-300 cursor-pointer ${
                        idx === currentIndex
                          ? "w-8 bg-[#B6A17E]"
                          : "w-3 bg-white/35 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {lightboxIndex !== null && (
        <PropertyLightbox
          images={safeImages}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onSelectIndex={setLightboxIndex}
          title={title}
        />
      )}
    </>
  );
}

/* ================= CLICKABLE ZOOMABLE GALLERY GRID ================= */
export function PropertyGalleryGrid({ images = [], title = "Property" }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  if (!images || images.length <= 1) return null;

  return (
    <>
      <div className="space-y-12">
        <div className="flex items-end justify-between gap-4">
          <h3 className="text-3xl font-serif text-muted-foreground">Gallery</h3>
          <span className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            {images.length} Photos
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {images.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => setLightboxIndex(i)}
              className="group relative aspect-square bg-muted overflow-hidden border border-border rounded-xl shadow-lg text-left cursor-zoom-in focus:outline-none focus:ring-1 focus:ring-warm-brown"
            >
              <img
                src={img}
                alt={`${title} - ${i + 1}`}
                className="w-full h-full object-cover grayscale-[0.2] group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-300 flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-3.5 bg-[#080808]/80 border border-[#B6A17E]/60 text-[#B6A17E]">
                  <ZoomIn className="w-5 h-5" />
                </span>
              </div>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/60 text-white/80 text-[10px] tracking-widest uppercase">
                {i + 1} / {images.length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {lightboxIndex !== null && (
        <PropertyLightbox
          images={images}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onSelectIndex={setLightboxIndex}
          title={title}
        />
      )}
    </>
  );
}
