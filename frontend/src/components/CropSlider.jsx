import React, { useRef, useCallback, useEffect, useState } from 'react';

const WINDOW_SIZE = 179; // seconds — fixed

export default function CropSlider({ duration, cropStart, cropEnd, onChange }) {
  const trackRef = useRef(null);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartVal = useRef(0);
  const [hovering, setHovering] = useState(false);

  const maxStart = Math.max(0, duration - WINDOW_SIZE);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Percentages
  const startPct = duration > 0 ? (cropStart / duration) * 100 : 0;
  const windowPct = duration > 0 ? (WINDOW_SIZE / duration) * 100 : 100;

  // Convert pixel offset → seconds
  const pxToSec = useCallback((px) => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    return (px / rect.width) * duration;
  }, [duration]);

  // Clamp start to valid range
  const clampStart = (v) => Math.max(0, Math.min(maxStart, v));

  // ── Pointer down on the bar → start drag ──
  const onPointerDown = useCallback((e) => {
    e.preventDefault();
    dragging.current = true;
    dragStartX.current = e.clientX;
    dragStartVal.current = cropStart;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  }, [cropStart]);

  // ── Click on the track (outside bar) → jump window center there ──
  const onTrackClick = useCallback((e) => {
    if (dragging.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickPx = e.clientX - rect.left;
    const clickSec = (clickPx / rect.width) * duration;
    const newStart = clampStart(clickSec - WINDOW_SIZE / 2);
    onChange(newStart, newStart + WINDOW_SIZE);
  }, [duration, onChange, maxStart]);

  // ── Global pointer move & up ──
  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      const dx = e.clientX - dragStartX.current;
      const dSec = pxToSec(dx);
      const newStart = clampStart(dragStartVal.current + dSec);
      onChange(newStart, newStart + WINDOW_SIZE);
    };

    const onUp = () => {
      if (dragging.current) {
        dragging.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [pxToSec, onChange, maxStart]);

  return (
    <div className="crop-slider-container">
      {/* Title */}
      <div className="crop-slider-title">
        <span>✂️</span> 179 saniyeden uzun — vektörlenecek kesiti kaydırarak seçin
      </div>

      {/* Track area */}
      <div
        className="window-track"
        ref={trackRef}
        onClick={onTrackClick}
      >
        {/* "will be vectorized" mini label floating above the bar */}
        <div
          className="window-vectorize-label"
          style={{
            left: `${startPct}%`,
            width: `${windowPct}%`,
          }}
        >
          ⚡ vektörlenecek kesit
        </div>

        {/* The draggable bar itself */}
        <div
          className={`window-bar${hovering ? ' hover' : ''}`}
          style={{
            left: `${startPct}%`,
            width: `${windowPct}%`,
          }}
          onPointerDown={onPointerDown}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
          role="slider"
          aria-label="Kesit pozisyonu"
          aria-valuemin={0}
          aria-valuemax={Math.round(maxStart)}
          aria-valuenow={Math.round(cropStart)}
          tabIndex={0}
        />
      </div>

      {/* Info bar */}
      <div className="crop-range-info">
        <span>{formatTime(0)}</span>
        <div className="crop-range-values">
          {formatTime(cropStart)} → {formatTime(cropEnd)}
          <span style={{ opacity: 0.45, fontSize: '0.8em', marginLeft: 6 }}>({WINDOW_SIZE}s)</span>
        </div>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}
