"use client";

import { useState } from "react";
import { copyToClipboard } from "@/lib/utils";

interface TableOutputProps {
  html: string;
}

export default function TableOutput({ html }: TableOutputProps) {
  const [tab, setTab] = useState<"code" | "preview">("code");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(html);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!html) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[var(--card-border)] text-sm text-[var(--muted)]">
        Output will appear here
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1">
          <button
            onClick={() => setTab("code")}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              tab === "code" ? "bg-[var(--card)] text-white" : "text-[var(--muted)]"
            }`}
          >
            Code
          </button>
          <button
            onClick={() => setTab("preview")}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              tab === "preview" ? "bg-[var(--card)] text-white" : "text-[var(--muted)]"
            }`}
          >
            Preview
          </button>
        </div>
        <button
          onClick={handleCopy}
          className="copy-btn rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent)]/80"
        >
          {copied ? "Copied!" : "Copy HTML"}
        </button>
      </div>

      {tab === "code" ? (
        <div className="code-output">{html}</div>
      ) : (
        <div
          className="overflow-x-auto rounded-lg border border-[var(--card-border)] bg-white p-4"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}
