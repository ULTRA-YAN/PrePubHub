import Link from "next/link";

const tools = [
  {
    name: "CTA Generator",
    description: "Generate Webflow-ready HTML for call-to-action blocks. Choose from dark or purple templates with live preview.",
    href: "/cta",
    icon: "M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122",
  },
  {
    name: "Table Formatter",
    description: "Convert screenshots, CSV, XLSX, and text into Webflow-ready HTML tables using AI-powered extraction.",
    href: "/table",
    icon: "M3 10h18M3 14h18M3 6h18M3 18h18M7 6v12M11 6v12M15 6v12",
  },
  {
    name: "YouTube Embed",
    description: "Paste a YouTube URL and get Webflow-ready embed HTML with lazy-loaded thumbnails and click-to-play.",
    href: "/youtube",
    icon: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664zM21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    name: "ScreenShooter",
    description: "Capture webpage screenshots, convert image formats, and generate alt text — all in one tool.",
    href: "/screenshot",
    icon: "M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z",
  },
];

export default function Home() {
  return (
    <div>
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">PrePubHub</h1>
        <p className="mt-2 text-[var(--muted)]">
          Your pre-publication tool suite. Pick a tool to get started.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="group rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6 transition-all hover:border-[var(--accent)] hover:shadow-lg hover:shadow-[var(--accent)]/5"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)]/10">
              <svg
                className="h-5 w-5 text-[var(--accent-light)]"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={tool.icon} />
              </svg>
            </div>
            <h2 className="text-lg font-semibold group-hover:text-[var(--accent-light)]">
              {tool.name}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{tool.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
