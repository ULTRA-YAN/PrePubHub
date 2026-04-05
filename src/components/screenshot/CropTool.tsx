"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface CropToolProps {
  imageBlobUrl: string;
  onCrop: (croppedBlob: Blob) => void;
  onClose: () => void;
}

export default function CropTool({ imageBlobUrl, onCrop, onClose }: CropToolProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0, natW: 0, natH: 0 });
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ mx: 0, my: 0, cx: 0, cy: 0, cw: 0, ch: 0 });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const maxW = Math.min(800, window.innerWidth - 80);
      const scale = maxW / img.naturalWidth;
      const dispW = maxW;
      const dispH = img.naturalHeight * scale;
      setImgSize({ w: dispW, h: dispH, natW: img.naturalWidth, natH: img.naturalHeight });
      setCrop({ x: dispW * 0.1, y: dispH * 0.1, w: dispW * 0.8, h: dispH * 0.8 });
    };
    img.src = imageBlobUrl;
  }, [imageBlobUrl]);

  const handleMouseDown = useCallback((e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(handle);
    setDragStart({ mx: e.clientX, my: e.clientY, cx: crop.x, cy: crop.y, cw: crop.w, ch: crop.h });
  }, [crop]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.mx;
      const dy = e.clientY - dragStart.my;
      setCrop((prev) => {
        let { x, y, w, h } = { x: dragStart.cx, y: dragStart.cy, w: dragStart.cw, h: dragStart.ch };
        if (dragging === "move") { x += dx; y += dy; }
        else if (dragging === "se") { w += dx; h += dy; }
        else if (dragging === "sw") { x += dx; w -= dx; h += dy; }
        else if (dragging === "ne") { w += dx; y += dy; h -= dy; }
        else if (dragging === "nw") { x += dx; y += dy; w -= dx; h -= dy; }
        x = Math.max(0, Math.min(x, imgSize.w - 20));
        y = Math.max(0, Math.min(y, imgSize.h - 20));
        w = Math.max(20, Math.min(w, imgSize.w - x));
        h = Math.max(20, Math.min(h, imgSize.h - y));
        return { x, y, w, h };
      });
    };
    const onUp = () => setDragging(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [dragging, dragStart, imgSize]);

  const doCrop = async () => {
    const scale = imgSize.natW / imgSize.w;
    const sx = crop.x * scale, sy = crop.y * scale, sw = crop.w * scale, sh = crop.h * scale;
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d")!;
    const img = new Image();
    img.src = imageBlobUrl;
    await new Promise((r) => (img.onload = r));
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    canvas.toBlob((blob) => { if (blob) onCrop(blob); }, "image/png");
  };

  if (!imgSize.w) return null;

  const handle = (pos: string, cursor: string, style: React.CSSProperties) => (
    <div onMouseDown={(e) => handleMouseDown(e, pos)}
      style={{ position: "absolute", width: 10, height: 10, background: "#7c3aed", borderRadius: 2, cursor, ...style }} />
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={onClose}>
      <div className="rounded-xl bg-[var(--card)] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold">Crop Screenshot</span>
          <div className="flex gap-2">
            <button onClick={doCrop} className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white">Crop</button>
            <button onClick={onClose} className="rounded-lg border border-[var(--card-border)] px-4 py-1.5 text-sm">Cancel</button>
          </div>
        </div>
        <div ref={containerRef} style={{ position: "relative", width: imgSize.w, height: imgSize.h, overflow: "hidden", borderRadius: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageBlobUrl} alt="Crop" style={{ width: imgSize.w, height: imgSize.h, display: "block" }} />
          {/* Overlay */}
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)",
            clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 ${crop.y}px, ${crop.x}px ${crop.y}px, ${crop.x}px ${crop.y + crop.h}px, ${crop.x + crop.w}px ${crop.y + crop.h}px, ${crop.x + crop.w}px ${crop.y}px, 0 ${crop.y}px)` }} />
          {/* Crop border */}
          <div onMouseDown={(e) => handleMouseDown(e, "move")}
            style={{ position: "absolute", left: crop.x, top: crop.y, width: crop.w, height: crop.h, border: "2px solid #7c3aed", cursor: "move", boxSizing: "border-box" }}>
            {handle("nw", "nw-resize", { top: -5, left: -5 })}
            {handle("ne", "ne-resize", { top: -5, right: -5 })}
            {handle("sw", "sw-resize", { bottom: -5, left: -5 })}
            {handle("se", "se-resize", { bottom: -5, right: -5 })}
          </div>
        </div>
      </div>
    </div>
  );
}
