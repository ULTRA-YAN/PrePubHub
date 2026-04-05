"use client";

interface CTAPreviewProps {
  html: string;
}

export default function CTAPreview({ html }: CTAPreviewProps) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-medium text-[var(--muted)]">Preview</h3>
      <div
        className="rounded-lg border border-[var(--card-border)] bg-white p-6"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
