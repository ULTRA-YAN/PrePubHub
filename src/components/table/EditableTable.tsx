"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface TableData {
  headers: string[];
  rows: string[][];
  colWidths: string[];
  headerStyles: string[];
  rowStyles: string[];
}

function parseHtmlTable(html: string): TableData | null {
  if (typeof window === "undefined") return null;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const table = doc.querySelector("table");
  if (!table) return null;

  const trs = Array.from(table.querySelectorAll("tr"));
  if (trs.length === 0) return null;

  const headerRow = trs[0];
  const headerCells = Array.from(headerRow.querySelectorAll("td, th"));
  const headers = headerCells.map((c) => c.textContent?.trim() || "");
  const colWidths = headerCells.map((c) => {
    const style = (c as HTMLElement).getAttribute("style") || "";
    const match = style.match(/width:\s*([^;]+)/);
    return match ? match[1].trim() : "";
  });
  const headerStyles = headerCells.map((c) => (c as HTMLElement).getAttribute("style") || "");
  const rowStyles = trs.map((tr) => tr.getAttribute("style") || "");

  const rows = trs.slice(1).map((tr) =>
    Array.from(tr.querySelectorAll("td, th")).map((c) => c.textContent?.trim() || "")
  );

  return { headers, rows, colWidths, headerStyles, rowStyles };
}

function regenerateHtml(data: TableData, highlightedRows: Set<number>, highlightColor: string): string {
  const headerCells = data.headers
    .map((h, i) => {
      const widthStr = data.colWidths[i] ? `width: ${data.colWidths[i]};` : "";
      return `    <td style="padding: 8px; ${widthStr} vertical-align: top; font-weight: 600;">${escapeHtml(h)}</td>`;
    })
    .join("\n");

  const bodyRows = data.rows
    .map((row, ri) => {
      const bgStyle = highlightedRows.has(ri) ? ` background-color: ${highlightColor};` : "";
      const cells = row
        .map((cell) => `    <td style="padding: 8px; vertical-align: top;">${escapeHtml(cell)}</td>`)
        .join("\n");
      return `  <tr style="border-bottom: 1px solid #d3d3d3;${bgStyle}">\n${cells}\n  </tr>`;
    })
    .join("\n");

  return `<table style="width:100%; text-align: left; border-collapse: collapse;">
  <tr style="border-bottom: 1px solid #d3d3d3;">
${headerCells}
  </tr>
${bodyRows}
</table>`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

interface EditableTableProps {
  html: string;
  onHtmlChange: (html: string) => void;
}

export default function EditableTable({ html, onHtmlChange }: EditableTableProps) {
  const [data, setData] = useState<TableData | null>(null);
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [highlightedRows, setHighlightedRows] = useState<Set<number>>(new Set());
  const [highlightColor, setHighlightColor] = useState("#FEFCE8");
  const [draggedCol, setDraggedCol] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<number | null>(null);
  const editRef = useRef<HTMLTableCellElement>(null);

  useEffect(() => {
    const parsed = parseHtmlTable(html);
    if (parsed) setData(parsed);
  }, [html]);

  const commitEdit = useCallback(() => {
    if (!editingCell || !editRef.current || !data) return;
    const { row, col } = editingCell;
    const newText = editRef.current.innerText.trim();
    const newData = { ...data };
    if (row === -1) {
      newData.headers = [...data.headers];
      newData.headers[col] = newText;
    } else {
      newData.rows = data.rows.map((r, i) => (i === row ? r.map((c, j) => (j === col ? newText : c)) : [...r]));
    }
    setData(newData);
    setEditingCell(null);
    onHtmlChange(regenerateHtml(newData, highlightedRows, highlightColor));
  }, [editingCell, data, onHtmlChange, highlightedRows, highlightColor]);

  const toggleHighlight = (rowIndex: number) => {
    const next = new Set(highlightedRows);
    if (next.has(rowIndex)) next.delete(rowIndex);
    else next.add(rowIndex);
    setHighlightedRows(next);
    if (data) onHtmlChange(regenerateHtml(data, next, highlightColor));
  };

  const reorderColumns = (from: number, to: number) => {
    if (!data || from === to) return;
    const reorder = <T,>(arr: T[]) => {
      const result = [...arr];
      const [item] = result.splice(from, 1);
      result.splice(to, 0, item);
      return result;
    };
    const newData: TableData = {
      headers: reorder(data.headers),
      rows: data.rows.map((row) => reorder(row)),
      colWidths: reorder(data.colWidths),
      headerStyles: reorder(data.headerStyles),
      rowStyles: data.rowStyles,
    };
    setData(newData);
    onHtmlChange(regenerateHtml(newData, highlightedRows, highlightColor));
  };

  if (!data) return <div className="p-4 text-sm text-[var(--muted)]">No table to display</div>;

  return (
    <div>
      {/* Highlight color picker */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[var(--card-border)] bg-[var(--background)]">
        <span className="text-xs text-[var(--muted)]">Highlight color:</span>
        <input type="color" value={highlightColor} onChange={(e) => {
          setHighlightColor(e.target.value);
          if (data && highlightedRows.size > 0) onHtmlChange(regenerateHtml(data, highlightedRows, e.target.value));
        }} className="h-5 w-5 cursor-pointer rounded border border-[var(--card-border)] bg-transparent p-0" />
        <span className="text-[10px] text-[var(--muted)]">Click row edge to highlight</span>
      </div>

      <div className="overflow-x-auto bg-white">
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          {/* Header */}
          <thead>
            <tr style={{ borderBottom: "1px solid #d3d3d3" }}>
              <th style={{ width: 28, padding: 4 }} />
              {data.headers.map((h, ci) => (
                <th
                  key={ci}
                  draggable
                  onDragStart={() => setDraggedCol(ci)}
                  onDragOver={(e) => { e.preventDefault(); setDragOverCol(ci); }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={() => { if (draggedCol !== null) reorderColumns(draggedCol, ci); setDraggedCol(null); setDragOverCol(null); }}
                  onDragEnd={() => { setDraggedCol(null); setDragOverCol(null); }}
                  ref={editingCell?.row === -1 && editingCell?.col === ci ? editRef : undefined}
                  contentEditable={editingCell?.row === -1 && editingCell?.col === ci}
                  suppressContentEditableWarning
                  onClick={() => { if (!editingCell) setEditingCell({ row: -1, col: ci }); }}
                  onBlur={commitEdit}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitEdit(); } if (e.key === "Escape") setEditingCell(null); }}
                  style={{
                    padding: "8px",
                    fontWeight: 600,
                    fontSize: 14,
                    color: "#374151",
                    backgroundColor: "#f9fafb",
                    cursor: "grab",
                    borderLeft: dragOverCol === ci ? "3px solid var(--accent, #7c3aed)" : "none",
                    outline: editingCell?.row === -1 && editingCell?.col === ci ? "2px solid #7c3aed" : "none",
                    borderRadius: editingCell?.row === -1 && editingCell?.col === ci ? 2 : 0,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, ri) => (
              <tr key={ri} style={{
                borderBottom: "1px solid #d3d3d3",
                backgroundColor: highlightedRows.has(ri) ? highlightColor : (ri % 2 === 1 ? "#f9fafb" : undefined),
              }}>
                {/* Highlight toggle */}
                <td style={{ width: 28, padding: 4, textAlign: "center" }}>
                  <button
                    onClick={() => toggleHighlight(ri)}
                    className="opacity-30 hover:opacity-100 transition-opacity"
                    title="Toggle highlight"
                    style={{ fontSize: 12, lineHeight: 1, border: "none", background: "none", cursor: "pointer" }}
                  >
                    {highlightedRows.has(ri) ? "★" : "☆"}
                  </button>
                </td>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    ref={editingCell?.row === ri && editingCell?.col === ci ? editRef : undefined}
                    contentEditable={editingCell?.row === ri && editingCell?.col === ci}
                    suppressContentEditableWarning
                    onClick={() => { if (!editingCell) setEditingCell({ row: ri, col: ci }); }}
                    onBlur={commitEdit}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitEdit(); } if (e.key === "Escape") setEditingCell(null); }}
                    style={{
                      padding: "8px",
                      fontSize: 14,
                      color: "#4b5563",
                      cursor: "text",
                      outline: editingCell?.row === ri && editingCell?.col === ci ? "2px solid #7c3aed" : "none",
                      borderRadius: editingCell?.row === ri && editingCell?.col === ci ? 2 : 0,
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
