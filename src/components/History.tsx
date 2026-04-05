"use client";

import { useState, useEffect, useCallback } from "react";

export interface HistoryEntry {
  id: string;
  label: string;
  html: string;
  timestamp: number;
}

interface HistoryProps {
  storageKey: string;
  onSelect: (entry: HistoryEntry) => void;
  currentHtml: string;
}

function generateLabel(html: string, toolType: string): string {
  // Try to extract meaningful text from the HTML
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const snippet = text.slice(0, 50);
  if (snippet.length > 5) return snippet + (text.length > 50 ? "..." : "");
  return `${toolType} output`;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `Today ${time}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${time}`;
}

export function useHistory(storageKey: string) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        setEntries(JSON.parse(stored));
      } catch {
        // ignore
      }
    }
  }, [storageKey]);

  const save = useCallback(
    (html: string, toolType: string) => {
      if (!html.trim()) return;
      const entry: HistoryEntry = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        label: generateLabel(html, toolType),
        html,
        timestamp: Date.now(),
      };
      const updated = [entry, ...entries].slice(0, 20); // keep last 20
      setEntries(updated);
      localStorage.setItem(storageKey, JSON.stringify(updated));
    },
    [entries, storageKey]
  );

  const remove = useCallback(
    (id: string) => {
      const updated = entries.filter((e) => e.id !== id);
      setEntries(updated);
      localStorage.setItem(storageKey, JSON.stringify(updated));
    },
    [entries, storageKey]
  );

  const clear = useCallback(() => {
    setEntries([]);
    localStorage.removeItem(storageKey);
  }, [storageKey]);

  return { entries, save, remove, clear };
}

export default function History({ storageKey, onSelect, currentHtml }: HistoryProps) {
  const { entries, save, remove, clear } = useHistory(storageKey);
  const [open, setOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState("");

  const toolType = storageKey.includes("cta") ? "CTA" : storageKey.includes("table") ? "Table" : "YouTube";

  // Auto-save when currentHtml settles on something new and non-empty
  useEffect(() => {
    if (!currentHtml.trim()) return;
    if (currentHtml === lastSaved) return;
    // Don't save if it matches the most recent entry
    if (entries.length > 0 && entries[0].html === currentHtml) {
      setLastSaved(currentHtml);
      return;
    }

    // 3 second debounce — saves only when you stop making changes
    const timer = setTimeout(() => {
      save(currentHtml, toolType);
      setLastSaved(currentHtml);
    }, 3000);

    return () => clearTimeout(timer);
  }, [currentHtml]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <svg
            className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
          History ({entries.length})
        </button>
        {entries.length > 0 && open && (
          <button
            onClick={clear}
            className="ml-auto text-xs text-red-400 hover:text-red-300"
          >
            Clear all
          </button>
        )}
      </div>

      {open && (
        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
          {entries.length === 0 ? (
            <p className="text-xs text-[var(--muted)] py-3 text-center">No history yet</p>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="group flex items-center justify-between rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 py-2 hover:border-[var(--accent)] transition-colors"
              >
                <button
                  onClick={() => onSelect(entry)}
                  className="flex-1 text-left min-w-0"
                >
                  <p className="text-sm truncate">{entry.label}</p>
                  <p className="text-xs text-[var(--muted)]">{formatTime(entry.timestamp)}</p>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(entry.id);
                  }}
                  className="ml-2 opacity-0 group-hover:opacity-100 text-[var(--muted)] hover:text-red-400 transition-all"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
