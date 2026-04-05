"use client";

import { useRef, useCallback, useEffect, useState } from "react";

interface FileUploaderProps {
  onFile: (file: File) => void;
  onText: (text: string) => void;
  loading: boolean;
}

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/csv",
  "text/plain",
  "text/markdown",
  "text/tab-separated-values",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];

export default function FileUploader({ onFile, onText, loading }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [factIndex, setFactIndex] = useState(0);

  const TABLE_FACTS = [
    "The oldest known table is from ancient Sumer, dating back to 2000 BC.",
    "HTML tables were originally designed for displaying data, not page layouts.",
    "Excel has over 17 billion cells per spreadsheet.",
    "The word 'table' comes from the Latin 'tabula', meaning a board or plank.",
    "The largest spreadsheet ever had over 1 million rows of climate data.",
    "The <table> tag was introduced in HTML 3.0 back in 1995.",
    "Spreadsheets were invented in 1979 with VisiCalc.",
    "The average office worker spends 2.5 hours per day on spreadsheets.",
    "CSV files were first used on IBM mainframes in the 1970s.",
    "Google Sheets processes over 2 billion cells per day.",
  ];

  useEffect(() => {
    if (!loading) {
      setProgress(0);
      return;
    }
    setProgress(0);
    setFactIndex(Math.floor(Math.random() * TABLE_FACTS.length));

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const increment = Math.max(0.5, (90 - prev) * 0.06);
        return Math.min(90, prev + increment);
      });
    }, 200);

    const factInterval = setInterval(() => {
      setFactIndex((prev) => (prev + 1) % TABLE_FACTS.length);
    }, 4000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(factInterval);
    };
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFile = useCallback(
    (file: File) => {
      onFile(file);
    },
    [onFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dropRef.current?.classList.remove("border-[var(--accent)]");
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData.items;
      for (const item of items) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            handleFile(file);
            return;
          }
        }
      }
      // If no file, check for text
      const text = e.clipboardData.getData("text");
      if (text.trim()) {
        onText(text);
      }
    },
    [handleFile, onText]
  );

  return (
    <div
      ref={dropRef}
      onDrop={handleDrop}
      onDragOver={(e) => {
        e.preventDefault();
        dropRef.current?.classList.add("border-[var(--accent)]");
      }}
      onDragLeave={() => {
        dropRef.current?.classList.remove("border-[var(--accent)]");
      }}
      onPaste={handlePaste}
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--card-border)] bg-[var(--card)] p-12 text-center transition-colors hover:border-[var(--accent)] focus:border-[var(--accent)] focus:outline-none ${
        loading ? "pointer-events-none opacity-60" : ""
      }`}
    >
      {loading ? (
        <div className="flex w-full flex-col items-center gap-4">
          <svg
            className="h-8 w-8 text-[var(--accent)]"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
          <p className="text-sm font-medium">Generating table...</p>
          <div className="w-full max-w-xs">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--card-border)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-200 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-xs text-[var(--muted)]">{Math.round(progress)}%</p>
          </div>
          <p className="mt-2 max-w-xs text-center text-xs text-[var(--muted)] italic transition-opacity duration-500">
            {TABLE_FACTS[factIndex]}
          </p>
        </div>
      ) : (
        <>
          <svg
            className="mb-3 h-10 w-10 text-[var(--muted)]"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>
          <p className="text-sm font-medium">Drop a file, paste with Ctrl+V, or click to upload</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Images, CSV, TXT, Markdown, XLSX, PDF, or paste text directly
          </p>
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
        className="hidden"
      />
    </div>
  );
}
