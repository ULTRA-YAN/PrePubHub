"use client";

import { useState, useCallback } from "react";
import FileUploader from "@/components/table/FileUploader";
import OutputPanel from "@/components/OutputPanel";
import EditableTable from "@/components/table/EditableTable";
import History from "@/components/History";
import { copyToClipboard } from "@/lib/utils";
import {
  parseCSV,
  parseXLSX,
  parseMarkdownTable,
  tableToWebflowHTML,
  TableData,
} from "@/components/table/parsers";

function splitTables(html: string): string[] {
  const regex = /<table[\s\S]*?<\/table>/gi;
  const matches = html.match(regex);
  return matches && matches.length > 0 ? matches : html.trim() ? [html] : [];
}

export default function TablePage() {
  const [htmlTables, setHtmlTables] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [allCopied, setAllCopied] = useState(false);

  const processTableData = useCallback((data: TableData) => {
    if (data.headers.length === 0) {
      setError("No table data found in the input.");
      return;
    }
    setHtmlTables([tableToWebflowHTML(data)]);
    setError("");
  }, []);

  const handleAIExtract = useCallback(
    async (inputType: "image" | "text" | "pdf", content: string, mediaType?: string) => {
      setLoading(true);
      setError("");
      try {
        const body: Record<string, string> = { inputType };
        if (inputType === "image") {
          body.image = content;
          if (mediaType) body.mediaType = mediaType;
        } else if (inputType === "pdf") {
          body.pdf = content;
        } else {
          body.text = content;
        }

        const res = await fetch("/api/extract-table", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to extract table");
        }

        const data = await res.json();
        const tables = splitTables(data.html);
        setHtmlTables(tables);
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to process input");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleFile = useCallback(
    async (file: File) => {
      setError("");
      const ext = file.name.split(".").pop()?.toLowerCase();
      const type = file.type;

      if (ext === "csv" || ext === "tsv" || type === "text/csv" || type === "text/tab-separated-values") {
        const text = await file.text();
        processTableData(parseCSV(text));
        return;
      }
      if (ext === "xlsx" || ext === "xls" || type.includes("spreadsheet") || type.includes("excel")) {
        const buffer = await file.arrayBuffer();
        processTableData(parseXLSX(buffer));
        return;
      }
      if (ext === "md" || ext === "txt" || type === "text/plain" || type === "text/markdown") {
        const text = await file.text();
        if (text.includes("|")) { processTableData(parseMarkdownTable(text)); }
        else { await handleAIExtract("text", text); }
        return;
      }
      if (type.startsWith("image/")) {
        const buffer = await file.arrayBuffer();
        const base64 = btoa(new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ""));
        await handleAIExtract("image", base64, type);
        return;
      }
      if (ext === "pdf" || type === "application/pdf") {
        const buffer = await file.arrayBuffer();
        const base64 = btoa(new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ""));
        await handleAIExtract("pdf", base64);
        return;
      }
      setError("Unsupported file type.");
    },
    [processTableData, handleAIExtract]
  );

  const handleText = useCallback(
    async (text: string) => {
      setError("");
      if (text.includes("|")) { processTableData(parseMarkdownTable(text)); }
      else if (text.includes(",") || text.includes("\t")) { processTableData(parseCSV(text)); }
      else { await handleAIExtract("text", text); }
    },
    [processTableData, handleAIExtract]
  );

  const updateTable = (index: number, html: string) => {
    setHtmlTables((prev) => prev.map((t, i) => (i === index ? html : t)));
  };

  const allHtml = htmlTables.join("\n\n");

  const copyAll = async () => {
    await copyToClipboard(allHtml);
    setAllCopied(true);
    setTimeout(() => setAllCopied(false), 2000);
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Table Formatter</h1>
      <div className="space-y-6">
        <FileUploader onFile={handleFile} onText={handleText} loading={loading} />

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Multi-table header */}
        {htmlTables.length > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">{htmlTables.length} tables found</span>
            <button onClick={copyAll}
              className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white">
              {allCopied ? "Copied!" : "Copy All"}
            </button>
          </div>
        )}

        {/* Table outputs */}
        {htmlTables.length === 0 ? (
          <OutputPanel html="" emptyMessage="Output will appear here" />
        ) : (
          htmlTables.map((tableHtml, i) => (
            <div key={i}>
              {htmlTables.length > 1 && (
                <p className="mb-2 text-xs font-semibold text-[var(--muted)]">Table {i + 1}</p>
              )}
              <OutputPanel
                html={tableHtml}
                onHtmlChange={(h) => updateTable(i, h)}
                previewContent={
                  <EditableTable html={tableHtml} onHtmlChange={(h) => updateTable(i, h)} />
                }
                emptyMessage="Output will appear here"
              />
            </div>
          ))
        )}

        <History
          storageKey="prepubhub-history-table"
          currentHtml={allHtml}
          onSelect={(entry) => setHtmlTables(splitTables(entry.html))}
        />
      </div>
    </div>
  );
}
