"use client";

import { useState } from "react";
import { CTAConfig, ColorOverrides, TEMPLATES, generateDarkCTA, generatePurpleCTA } from "./templates";

interface CTAFormProps {
  config: CTAConfig;
  template: "dark" | "purple";
  colorOverrides: ColorOverrides;
  urlStatus?: "idle" | "checking" | "valid" | "invalid";
  onConfigChange: (config: CTAConfig) => void;
  onTemplateChange: (template: "dark" | "purple") => void;
  onColorOverridesChange: (overrides: ColorOverrides) => void;
}

function CharCounter({ current, max }: { current: number; max: number }) {
  const isOver = current > max;
  return (
    <span className={`text-xs ${isOver ? "text-red-400" : "text-[var(--muted)]"}`}>
      {current}/{max}
    </span>
  );
}

export default function CTAForm({ config, template, colorOverrides, urlStatus, onConfigChange, onTemplateChange, onColorOverridesChange }: CTAFormProps) {
  const [colorsOpen, setColorsOpen] = useState(false);

  const update = (field: keyof CTAConfig, value: string | boolean) => {
    onConfigChange({ ...config, [field]: value });
  };

  const updateColor = (field: keyof ColorOverrides, value: string | undefined) => {
    onColorOverridesChange({ ...colorOverrides, [field]: value });
  };

  // Generate mini previews for template gallery
  const generators = { dark: generateDarkCTA, purple: generatePurpleCTA };

  return (
    <div className="space-y-5">
      {/* Template Gallery */}
      <div>
        <label className="mb-2 block text-sm font-medium">Template</label>
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => {
            const previewHtml = generators[t.id](config, colorOverrides);
            return (
              <button
                key={t.id}
                onClick={() => onTemplateChange(t.id)}
                className={`rounded-xl border-2 overflow-hidden text-left transition-all ${
                  template === t.id
                    ? "border-[var(--accent)] shadow-md shadow-[var(--accent)]/10"
                    : "border-[var(--card-border)] hover:border-[var(--muted)]"
                }`}
              >
                <div className="h-24 overflow-hidden bg-white relative">
                  <div
                    className="absolute top-0 left-0 w-[290%] origin-top-left scale-[0.345]"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                </div>
                <div className="px-2.5 py-1.5 text-xs font-medium text-center">{t.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium">Heading</label>
          <CharCounter current={config.heading.length} max={50} />
        </div>
        <input type="text" value={config.heading} onChange={(e) => update("heading", e.target.value)} maxLength={50} placeholder="Your compelling headline"
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium">Subtext</label>
          <CharCounter current={config.subtext.length} max={75} />
        </div>
        <textarea value={config.subtext} onChange={(e) => update("subtext", e.target.value)} maxLength={75} rows={2} placeholder="Supporting description text"
          className="w-full resize-none rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium">Button Text</label>
          <CharCounter current={config.buttonText.length} max={15} />
        </div>
        <input type="text" value={config.buttonText} onChange={(e) => update("buttonText", e.target.value)} maxLength={15} placeholder="Start now"
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Button URL</label>
        <div className="relative">
          <input type="url" value={config.buttonUrl} onChange={(e) => update("buttonUrl", e.target.value)} placeholder="https://example.com"
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 pr-9 text-sm focus:border-[var(--accent)] focus:outline-none" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {urlStatus === "checking" && <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--accent)]" />}
            {urlStatus === "valid" && (
              <svg className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            )}
            {urlStatus === "invalid" && (
              <svg className="h-4 w-4 text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
          </div>
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={config.ssoEnabled} onChange={(e) => update("ssoEnabled", e.target.checked)}
          className="h-4 w-4 rounded border-[var(--card-border)] accent-[var(--accent)]" />
        <span className="text-sm">SSO Registration</span>
      </label>

      {/* Custom Colors Collapsible */}
      <div>
        <button onClick={() => setColorsOpen(!colorsOpen)}
          className="flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
          <svg className={`h-4 w-4 transition-transform ${colorsOpen ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
          Custom Colors
        </button>
        {colorsOpen && (
          <div className="mt-3 space-y-3 rounded-lg bg-[var(--background)] p-3 border border-[var(--card-border)]">
            {([
              { key: "backgroundColor" as const, label: "Background", default: template === "dark" ? "#1a1a2e" : "#7c3aed" },
              { key: "buttonColor" as const, label: "Button", default: template === "dark" ? "#7c3aed" : "#ffffff" },
              { key: "textColor" as const, label: "Text", default: "#ffffff" },
            ]).map((c) => (
              <div key={c.key} className="flex items-center gap-3">
                <input type="color" value={colorOverrides[c.key] || c.default}
                  onChange={(e) => updateColor(c.key, e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded border border-[var(--card-border)] bg-transparent p-0.5" />
                <span className="text-xs font-medium flex-1">{c.label}</span>
                <span className="text-[10px] text-[var(--muted)] font-mono">{colorOverrides[c.key] || c.default}</span>
                {colorOverrides[c.key] && (
                  <button onClick={() => updateColor(c.key, undefined)}
                    className="text-[10px] text-red-400 hover:text-red-300">Reset</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
