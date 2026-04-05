"use client";

import { useState } from "react";
import { copyToClipboard } from "@/lib/utils";

interface OutputPanelProps {
  html: string;
  onHtmlChange?: (html: string) => void;
  previewContent?: React.ReactNode;
  emptyMessage?: string;
  extraActions?: React.ReactNode;
}

export default function OutputPanel({ html, onHtmlChange, previewContent, emptyMessage = "Output will appear here", extraActions }: OutputPanelProps) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!html) return;
    const ok = await copyToClipboard(html);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!html) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[var(--card-border)] text-sm text-[var(--muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1">
          <button
            onClick={() => setTab("preview")}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              tab === "preview" ? "bg-[var(--card)] text-[var(--foreground)]" : "text-[var(--muted)]"
            }`}
          >
            Preview
          </button>
          <button
            onClick={() => setTab("code")}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              tab === "code" ? "bg-[var(--card)] text-[var(--foreground)]" : "text-[var(--muted)]"
            }`}
          >
            Code
          </button>
        </div>
        <div className="flex items-center gap-2">
          {extraActions}
          <button
            onClick={handleCopy}
            className="copy-btn rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent)]/80"
          >
            {copied ? "Copied!" : "Copy HTML"}
          </button>
        </div>
      </div>

      {tab === "preview" ? (
        previewContent ? (
          <div className="rounded-lg border border-[var(--card-border)] overflow-hidden">
            {previewContent}
          </div>
        ) : (
          <div
            className="overflow-x-auto rounded-lg border border-[var(--card-border)] bg-white p-4"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      ) : onHtmlChange ? (
        <textarea
          value={html}
          onChange={(e) => onHtmlChange(e.target.value)}
          spellCheck={false}
          className="code-output w-full min-h-[300px] resize-y focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
      ) : (
        <div className="code-output">{html}</div>
      )}
    </div>
  );
}
