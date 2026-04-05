"use client";

import { useState, useEffect } from "react";
import CTAForm from "@/components/cta/CTAForm";
import OutputPanel from "@/components/OutputPanel";
import History from "@/components/History";
import { CTAConfig, ColorOverrides, generateDarkCTA, generatePurpleCTA } from "@/components/cta/templates";
import { copyToClipboard } from "@/lib/utils";

const defaultConfig: CTAConfig = {
  heading: "Build better with Botpress",
  subtext: "Start building your AI-powered chatbot today. It's free to get started.",
  buttonText: "Start now",
  buttonUrl: "https://botpress.com",
  ssoEnabled: false,
};

export default function CTAPage() {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [config, setConfig] = useState<CTAConfig>(defaultConfig);
  const [template, setTemplate] = useState<"dark" | "purple">("dark");
  const [colorOverrides, setColorOverrides] = useState<ColorOverrides>({});
  const [saved, setSaved] = useState(false);
  const [htmlOverride, setHtmlOverride] = useState<string | null>(null);

  // URL validation
  const [urlStatus, setUrlStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");

  // Bulk mode
  const [bulkCsv, setBulkCsv] = useState("");
  const [bulkResults, setBulkResults] = useState<string[]>([]);
  const [bulkCopied, setBulkCopied] = useState(false);

  // Load saved config
  useEffect(() => {
    const stored = localStorage.getItem("prepubhub-cta");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.config) setConfig(parsed.config);
        if (parsed.template) setTemplate(parsed.template);
      } catch {}
    }
  }, []);

  // URL validation debounce
  useEffect(() => {
    if (!config.buttonUrl || !config.buttonUrl.startsWith("http")) {
      setUrlStatus("idle");
      return;
    }
    setUrlStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/check-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: config.buttonUrl }),
        });
        const data = await res.json();
        setUrlStatus(data.valid ? "valid" : "invalid");
      } catch {
        setUrlStatus("invalid");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [config.buttonUrl]);

  const gen = template === "dark" ? generateDarkCTA : generatePurpleCTA;
  const generatedHtml = gen(config, colorOverrides);
  const html = htmlOverride ?? generatedHtml;

  const handleConfigChange = (c: CTAConfig) => { setConfig(c); setHtmlOverride(null); };
  const handleTemplateChange = (t: "dark" | "purple") => { setTemplate(t); setHtmlOverride(null); };
  const handleColorChange = (o: ColorOverrides) => { setColorOverrides(o); setHtmlOverride(null); };

  const handleSave = () => {
    localStorage.setItem("prepubhub-cta", JSON.stringify({ config, template }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Export as PNG
  const exportAsPng = async () => {
    const el = document.getElementById("cta-preview-container");
    if (!el) return;
    const html2canvas = (await import("html2canvas")).default;
    const canvas = await html2canvas(el, { backgroundColor: "#ffffff", scale: 2 });
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cta-${template}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  // Bulk generate
  const generateBulk = () => {
    const lines = bulkCsv.split("\n").filter((l) => l.trim());
    const results = lines.map((line) => {
      const parts = line.split(",").map((p) => p.trim());
      const c: CTAConfig = {
        heading: parts[0] || "Heading",
        subtext: parts[1] || "Subtext",
        buttonText: parts[2] || "Click",
        buttonUrl: parts[3] || "#",
        ssoEnabled: config.ssoEnabled,
      };
      return gen(c, colorOverrides);
    });
    setBulkResults(results);
  };

  const copyAllBulk = async () => {
    await copyToClipboard(bulkResults.join("\n\n"));
    setBulkCopied(true);
    setTimeout(() => setBulkCopied(false), 2000);
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">CTA Generator</h1>
        <div className="flex gap-1 rounded-lg bg-[var(--card)] p-1 border border-[var(--card-border)]">
          <button onClick={() => setMode("single")}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${mode === "single" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
            Single
          </button>
          <button onClick={() => setMode("bulk")}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${mode === "bulk" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
            Bulk
          </button>
        </div>
      </div>

      {mode === "single" ? (
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Left: Form */}
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6">
            <CTAForm
              config={config} template={template} colorOverrides={colorOverrides} urlStatus={urlStatus}
              onConfigChange={handleConfigChange} onTemplateChange={handleTemplateChange} onColorOverridesChange={handleColorChange}
            />
            <div className="mt-6">
              <button onClick={handleSave}
                className="copy-btn rounded-lg border border-[var(--card-border)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]">
                {saved ? "Saved!" : "Save CTA"}
              </button>
            </div>
          </div>

          {/* Right: Output */}
          <div className="space-y-0">
            <OutputPanel
              html={html}
              onHtmlChange={setHtmlOverride}
              previewContent={
                <div id="cta-preview-container" className="bg-white p-6" dangerouslySetInnerHTML={{ __html: html }} />
              }
              emptyMessage="Fill in the form to see preview"
              extraActions={
                <button onClick={exportAsPng}
                  className="copy-btn rounded-lg border border-[var(--card-border)] px-3 py-1.5 text-sm font-medium hover:border-[var(--accent)]">
                  PNG
                </button>
              }
            />
            <History storageKey="prepubhub-history-cta" currentHtml={html} onSelect={(entry) => setHtmlOverride(entry.html)} />
          </div>
        </div>
      ) : (
        /* BULK MODE */
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">CSV Input (one CTA per line)</label>
              <textarea value={bulkCsv} onChange={(e) => setBulkCsv(e.target.value)} rows={8}
                placeholder={"Build with AI, Start building chatbots today, Try free, https://example.com\nScale fast, Enterprise-ready platform, Get demo, https://example.com/demo"}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none resize-y font-mono" />
              <p className="mt-1 text-xs text-[var(--muted)]">Format: heading, subtext, buttonText, buttonUrl</p>
            </div>
            <button onClick={generateBulk} disabled={!bulkCsv.trim()}
              className="rounded-lg bg-[var(--accent)] px-6 py-2 text-sm font-semibold text-white hover:bg-[var(--accent)]/80 disabled:opacity-50">
              Generate All
            </button>
          </div>

          <div className="space-y-4">
            {bulkResults.length > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{bulkResults.length} CTAs generated</span>
                <button onClick={copyAllBulk}
                  className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white">
                  {bulkCopied ? "Copied!" : "Copy All"}
                </button>
              </div>
            )}
            <div className="max-h-[600px] overflow-y-auto space-y-4">
              {bulkResults.map((h, i) => (
                <div key={i} className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] overflow-hidden">
                  <div className="bg-white p-4" dangerouslySetInnerHTML={{ __html: h }} />
                  <div className="flex items-center justify-between px-3 py-2 border-t border-[var(--card-border)]">
                    <span className="text-xs text-[var(--muted)]">CTA {i + 1}</span>
                    <button onClick={() => copyToClipboard(h)}
                      className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white">Copy</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
