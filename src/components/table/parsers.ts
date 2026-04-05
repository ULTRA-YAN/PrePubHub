import * as XLSX from "xlsx";

export interface TableData {
  headers: string[];
  rows: string[][];
}

export function parseCSV(text: string): TableData {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return { headers: [], rows: [] };

  const delimiter = text.includes("\t") ? "\t" : ",";
  const parsed = lines.map((line) => parseCSVLine(line, delimiter));

  return {
    headers: parsed[0],
    rows: parsed.slice(1),
  };
}

function parseCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseXLSX(buffer: ArrayBuffer): TableData {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });

  if (json.length === 0) return { headers: [], rows: [] };

  const headers = (json[0] as string[]).map((h) => String(h ?? ""));
  const rows = json.slice(1).map((row) =>
    (row as string[]).map((cell) => String(cell ?? ""))
  );

  return { headers, rows };
}

export function parseMarkdownTable(text: string): TableData {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim());
  const tableLines = lines.filter((l) => l.includes("|"));

  if (tableLines.length < 2) return { headers: [], rows: [] };

  const parseLine = (line: string) =>
    line
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c && !/^[-:]+$/.test(c));

  const headers = parseLine(tableLines[0]);
  // Skip separator line (index 1 if it's dashes)
  const dataStart = tableLines[1] && /^[\s|:-]+$/.test(tableLines[1]) ? 2 : 1;
  const rows = tableLines.slice(dataStart).map(parseLine);

  return { headers, rows };
}

export function tableToWebflowHTML(data: TableData): string {
  if (data.headers.length === 0) return "";

  const escapeHtml = (str: string) =>
    str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const headerCells = data.headers
    .map((h) => `      <th style="padding: 12px 16px; text-align: left; font-weight: 600; font-size: 14px; color: #374151; background-color: #f9fafb; border-bottom: 2px solid #e5e7eb;">${escapeHtml(h)}</th>`)
    .join("\n");

  const bodyRows = data.rows
    .map(
      (row, i) =>
        `    <tr${i % 2 === 1 ? ' style="background-color: #f9fafb;"' : ""}>\n${row
          .map(
            (cell) =>
              `      <td style="padding: 12px 16px; font-size: 14px; color: #4b5563; border-bottom: 1px solid #e5e7eb;">${escapeHtml(cell)}</td>`
          )
          .join("\n")}\n    </tr>`
    )
    .join("\n");

  return `<div style="overflow-x: auto; margin: 24px 0;">
  <table style="width: 100%; border-collapse: collapse; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
    <thead>
    <tr>
${headerCells}
    </tr>
    </thead>
    <tbody>
${bodyRows}
    </tbody>
  </table>
</div>`;
}
