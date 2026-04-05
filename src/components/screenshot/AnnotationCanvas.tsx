"use client";

import { useState, useRef, useEffect, useCallback } from "react";

type Tool = "freehand" | "rect" | "arrow" | "text";
type Annotation =
  | { type: "freehand"; points: [number, number][]; color: string; width: number }
  | { type: "rect"; start: [number, number]; end: [number, number]; color: string; width: number }
  | { type: "arrow"; start: [number, number]; end: [number, number]; color: string; width: number }
  | { type: "text"; position: [number, number]; text: string; color: string; fontSize: number };

interface AnnotationCanvasProps {
  imageBlobUrl: string;
  onSave: (blob: Blob) => void;
  onClose: () => void;
}

function drawAnnotation(ctx: CanvasRenderingContext2D, a: Annotation) {
  ctx.strokeStyle = a.color;
  ctx.fillStyle = a.color;

  if (a.type === "freehand") {
    if (a.points.length < 2) return;
    ctx.lineWidth = a.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(a.points[0][0], a.points[0][1]);
    for (let i = 1; i < a.points.length; i++) ctx.lineTo(a.points[i][0], a.points[i][1]);
    ctx.stroke();
  } else if (a.type === "rect") {
    ctx.lineWidth = a.width;
    const x = Math.min(a.start[0], a.end[0]), y = Math.min(a.start[1], a.end[1]);
    const w = Math.abs(a.end[0] - a.start[0]), h = Math.abs(a.end[1] - a.start[1]);
    ctx.strokeRect(x, y, w, h);
  } else if (a.type === "arrow") {
    ctx.lineWidth = a.width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.start[0], a.start[1]);
    ctx.lineTo(a.end[0], a.end[1]);
    ctx.stroke();
    const angle = Math.atan2(a.end[1] - a.start[1], a.end[0] - a.start[0]);
    const headLen = 12 + a.width * 2;
    ctx.beginPath();
    ctx.moveTo(a.end[0], a.end[1]);
    ctx.lineTo(a.end[0] - headLen * Math.cos(angle - 0.4), a.end[1] - headLen * Math.sin(angle - 0.4));
    ctx.lineTo(a.end[0] - headLen * Math.cos(angle + 0.4), a.end[1] - headLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
  } else if (a.type === "text") {
    ctx.font = `bold ${a.fontSize}px sans-serif`;
    ctx.fillText(a.text, a.position[0], a.position[1]);
  }
}

export default function AnnotationCanvas({ imageBlobUrl, onSave, onClose }: AnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0, natW: 0, natH: 0 });
  const [tool, setTool] = useState<Tool>("arrow");
  const [color, setColor] = useState("#EF4444");
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [currentAnnotation, setCurrentAnnotation] = useState<Annotation | null>(null);
  const [textInput, setTextInput] = useState<{ x: number; y: number } | null>(null);
  const [textValue, setTextValue] = useState("");
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const maxW = Math.min(800, window.innerWidth - 80);
      const scale = maxW / img.naturalWidth;
      setImgSize({ w: maxW, h: img.naturalHeight * scale, natW: img.naturalWidth, natH: img.naturalHeight });
      imgRef.current = img;
    };
    img.src = imageBlobUrl;
  }, [imageBlobUrl]);

  const getPos = (e: React.MouseEvent): [number, number] => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgRef.current) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    annotations.forEach((a) => drawAnnotation(ctx, a));
    if (currentAnnotation) drawAnnotation(ctx, currentAnnotation);
  }, [annotations, currentAnnotation]);

  useEffect(() => { redraw(); }, [redraw]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getPos(e);
    if (tool === "text") {
      setTextInput({ x: pos[0], y: pos[1] });
      setTextValue("");
      return;
    }
    setDrawing(true);
    if (tool === "freehand") setCurrentAnnotation({ type: "freehand", points: [pos], color, width: strokeWidth });
    else if (tool === "rect") setCurrentAnnotation({ type: "rect", start: pos, end: pos, color, width: strokeWidth });
    else if (tool === "arrow") setCurrentAnnotation({ type: "arrow", start: pos, end: pos, color, width: strokeWidth });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!drawing || !currentAnnotation) return;
    const pos = getPos(e);
    if (currentAnnotation.type === "freehand") {
      setCurrentAnnotation({ ...currentAnnotation, points: [...currentAnnotation.points, pos] });
    } else if (currentAnnotation.type === "rect") {
      setCurrentAnnotation({ ...currentAnnotation, end: pos });
    } else if (currentAnnotation.type === "arrow") {
      setCurrentAnnotation({ ...currentAnnotation, end: pos });
    }
  };

  const handleMouseUp = () => {
    if (currentAnnotation) {
      setAnnotations((prev) => [...prev, currentAnnotation]);
      setCurrentAnnotation(null);
    }
    setDrawing(false);
  };

  const commitText = () => {
    if (textInput && textValue.trim()) {
      setAnnotations((prev) => [...prev, { type: "text", position: [textInput.x, textInput.y], text: textValue, color, fontSize: 16 + strokeWidth * 2 }]);
    }
    setTextInput(null);
    setTextValue("");
  };

  const undo = () => setAnnotations((prev) => prev.slice(0, -1));
  const clear = () => setAnnotations([]);

  const save = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = imgSize.natW;
    canvas.height = imgSize.natH;
    const ctx = canvas.getContext("2d")!;
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0);
    const scale = imgSize.natW / imgSize.w;
    ctx.save();
    ctx.scale(scale, scale);
    annotations.forEach((a) => drawAnnotation(ctx, a));
    ctx.restore();
    canvas.toBlob((blob) => { if (blob) onSave(blob); }, "image/png");
  };

  if (!imgSize.w) return null;

  const toolBtn = (t: Tool, label: string) => (
    <button key={t} onClick={() => setTool(t)}
      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${tool === t ? "bg-[var(--accent)] text-white" : "border border-[var(--card-border)] hover:border-[var(--accent)]"}`}>
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={onClose}>
      <div className="rounded-xl bg-[var(--card)] p-4 shadow-2xl max-h-[95vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {toolBtn("arrow", "Arrow")}
          {toolBtn("rect", "Rectangle")}
          {toolBtn("freehand", "Freehand")}
          {toolBtn("text", "Text")}
          <div className="w-px h-5 bg-[var(--card-border)]" />
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-6 w-6 cursor-pointer rounded border border-[var(--card-border)] p-0" />
          <select value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="rounded border border-[var(--card-border)] bg-[var(--background)] px-1.5 py-0.5 text-xs">
            <option value={2}>Thin</option><option value={3}>Medium</option><option value={6}>Thick</option>
          </select>
          <div className="w-px h-5 bg-[var(--card-border)]" />
          <button onClick={undo} className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">Undo</button>
          <button onClick={clear} className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs text-red-400 hover:border-red-400">Clear</button>
          <div className="ml-auto flex gap-2">
            <button onClick={save} className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white">Save</button>
            <button onClick={onClose} className="rounded-lg border border-[var(--card-border)] px-4 py-1.5 text-sm">Cancel</button>
          </div>
        </div>
        <div style={{ position: "relative", width: imgSize.w, height: imgSize.h, borderRadius: 8, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageBlobUrl} alt="Annotate" style={{ width: imgSize.w, height: imgSize.h, display: "block" }} />
          <canvas ref={canvasRef} width={imgSize.w} height={imgSize.h}
            style={{ position: "absolute", top: 0, left: 0, cursor: tool === "text" ? "text" : "crosshair" }}
            onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} />
          {textInput && (
            <input autoFocus type="text" value={textValue} onChange={(e) => setTextValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") commitText(); if (e.key === "Escape") { setTextInput(null); setTextValue(""); } }}
              onBlur={commitText}
              style={{ position: "absolute", left: textInput.x, top: textInput.y - 10, background: "rgba(255,255,255,0.9)", border: `2px solid ${color}`, borderRadius: 4, padding: "2px 6px", fontSize: 14, outline: "none", minWidth: 80, color: "#000" }} />
          )}
        </div>
      </div>
    </div>
  );
}
