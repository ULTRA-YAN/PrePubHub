"use client";

import { useState, useEffect } from "react";
import { extractYouTubeInfo, copyToClipboard, parseStartTime } from "@/lib/utils";
import { generateYouTubeEmbed, generatePlaylistEmbed, YouTubeEmbedOptions } from "@/components/youtube/template";
import OutputPanel from "@/components/OutputPanel";
import History from "@/components/History";

interface BatchResult {
  url: string;
  type: "video" | "playlist";
  id: string;
  title: string;
  html: string;
  error?: string;
}

export default function YouTubePage() {
  const [mode, setMode] = useState<"single" | "batch">("single");

  // Single mode
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [fetchingTitle, setFetchingTitle] = useState(false);
  const [htmlOverride, setHtmlOverride] = useState<string | null>(null);

  // Options
  const [thumbnailQuality, setThumbnailQuality] = useState<"maxresdefault" | "sddefault" | "hqdefault">("sddefault");
  const [startTimeInput, setStartTimeInput] = useState("");
  const [showTitle, setShowTitle] = useState(true);
  const [customCaption, setCustomCaption] = useState("");

  // Batch mode
  const [batchUrls, setBatchUrls] = useState("");
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchCopied, setBatchCopied] = useState(false);

  // Detect video/playlist
  const info = url ? extractYouTubeInfo(url) : null;

  useEffect(() => {
    setHtmlOverride(null);
    if (!info || info.type !== "video") {
      setFetchingTitle(false);
      return;
    }
    if (!title) {
      setFetchingTitle(true);
      fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${info.id}`)
        .then((r) => r.json())
        .then((data) => { if (data.title) setTitle(data.title); })
        .catch(() => {})
        .finally(() => setFetchingTitle(false));
    }
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps

  const options: YouTubeEmbedOptions = {
    thumbnailQuality,
    startTime: parseStartTime(startTimeInput),
    showTitle,
    customCaption: customCaption || undefined,
  };

  let generatedHtml = "";
  if (info?.type === "video") {
    generatedHtml = generateYouTubeEmbed(info.id, title || "Video Title", options);
  } else if (info?.type === "playlist") {
    generatedHtml = generatePlaylistEmbed(info.id, title || "YouTube Playlist");
  }
  const html = htmlOverride ?? generatedHtml;

  // Batch generate
  const generateBatch = async () => {
    const urls = batchUrls.split("\n").map((u) => u.trim()).filter((u) => u);
    if (!urls.length) return;
    setBatchLoading(true);
    const results = await Promise.all(
      urls.map(async (rawUrl) => {
        const urlInfo = extractYouTubeInfo(rawUrl);
        if (!urlInfo) return { url: rawUrl, type: "video" as const, id: "", title: "", html: "", error: "Invalid URL" };
        let fetchedTitle = "";
        if (urlInfo.type === "video") {
          try {
            const r = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${urlInfo.id}`);
            const d = await r.json();
            fetchedTitle = d.title || "Video";
          } catch { fetchedTitle = "Video"; }
        } else {
          fetchedTitle = "YouTube Playlist";
        }
        const embedHtml = urlInfo.type === "video"
          ? generateYouTubeEmbed(urlInfo.id, fetchedTitle, options)
          : generatePlaylistEmbed(urlInfo.id, fetchedTitle);
        return { url: rawUrl, type: urlInfo.type, id: urlInfo.id, title: fetchedTitle, html: embedHtml };
      })
    );
    setBatchResults(results);
    setBatchLoading(false);
  };

  const copyAllBatch = async () => {
    await copyToClipboard(batchResults.filter((r) => !r.error).map((r) => r.html).join("\n\n"));
    setBatchCopied(true);
    setTimeout(() => setBatchCopied(false), 2000);
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">YouTube Embed Generator</h1>
        <div className="flex gap-1 rounded-lg bg-[var(--card)] p-1 border border-[var(--card-border)]">
          <button onClick={() => setMode("single")}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${mode === "single" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
            Single
          </button>
          <button onClick={() => setMode("batch")}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${mode === "batch" ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"}`}>
            Batch
          </button>
        </div>
      </div>

      {mode === "single" ? (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6 space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">YouTube URL</label>
              <input type="url" value={url} onChange={(e) => { setUrl(e.target.value); setTitle(""); setCustomCaption(""); }}
                placeholder="https://youtube.com/watch?v=... or playlist URL"
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
              {url && !info && <p className="mt-1 text-xs text-red-400">Could not extract video or playlist ID</p>}
              {info?.type === "playlist" && (
                <span className="mt-1 inline-block rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                  Playlist
                </span>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Video Title {fetchingTitle && <span className="ml-2 text-xs text-[var(--muted)]">fetching...</span>}
              </label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="How to build an AI chatbot"
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
            </div>

            {/* Options */}
            <div className="space-y-3 rounded-lg bg-[var(--background)] p-3 border border-[var(--card-border)]">
              <div className="flex items-center gap-4">
                <label className="text-xs font-semibold uppercase text-[var(--muted)] flex flex-col gap-1">
                  Thumbnail
                  <select value={thumbnailQuality} onChange={(e) => setThumbnailQuality(e.target.value as typeof thumbnailQuality)}
                    className="rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]">
                    <option value="maxresdefault">High (1280x720)</option>
                    <option value="sddefault">Standard (640x480)</option>
                    <option value="hqdefault">Low (480x360)</option>
                  </select>
                </label>
                <label className="text-xs font-semibold uppercase text-[var(--muted)] flex flex-col gap-1">
                  Start at
                  <input type="text" value={startTimeInput} onChange={(e) => setStartTimeInput(e.target.value)}
                    placeholder="0:30" className="w-20 rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]" />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={showTitle} onChange={(e) => setShowTitle(e.target.checked)} className="accent-[var(--accent)]" />
                Show title overlay
              </label>
              {showTitle && (
                <div>
                  <label className="mb-1 block text-xs text-[var(--muted)]">Custom caption (optional)</label>
                  <input type="text" value={customCaption} onChange={(e) => setCustomCaption(e.target.value)}
                    placeholder="Override the title text..."
                    className="w-full rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm focus:border-[var(--accent)] focus:outline-none" />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-0">
            <OutputPanel
              html={html}
              previewContent={
                info?.type === "video" ? (
                  <div>
                    <div className="relative aspect-video bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://img.youtube.com/vi/${info.id}/${thumbnailQuality}.jpg`} alt={title || "Video thumbnail"} className="h-full w-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90">
                          <svg className="ml-1 h-7 w-7 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                        </div>
                      </div>
                    </div>
                    {showTitle && (title || customCaption) && (
                      <div className="bg-[var(--card)] p-3"><p className="text-sm font-medium">{customCaption || title}</p></div>
                    )}
                  </div>
                ) : info?.type === "playlist" ? (
                  <div className="flex aspect-video items-center justify-center bg-[var(--background)]">
                    <div className="text-center">
                      <svg className="mx-auto h-12 w-12 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
                      </svg>
                      <p className="mt-2 text-sm font-medium">Playlist: {title || info.id}</p>
                    </div>
                  </div>
                ) : undefined
              }
              emptyMessage="Paste a YouTube URL to see preview"
            />
            <History storageKey="prepubhub-history-youtube" currentHtml={html} onSelect={(entry) => setHtmlOverride(entry.html)} />
          </div>
        </div>
      ) : (
        /* BATCH MODE */
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">YouTube URLs (one per line)</label>
              <textarea value={batchUrls} onChange={(e) => setBatchUrls(e.target.value)} rows={8}
                placeholder={"https://youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/abc123def45\nhttps://youtube.com/playlist?list=PLxyz"}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none resize-y" />
            </div>
            <button onClick={generateBatch} disabled={batchLoading || !batchUrls.trim()}
              className="rounded-lg bg-[var(--accent)] px-6 py-2 text-sm font-semibold text-white hover:bg-[var(--accent)]/80 disabled:opacity-50 flex items-center gap-2">
              {batchLoading ? <><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Generating...</> : "Generate All"}
            </button>
          </div>

          <div className="space-y-4">
            {batchResults.length > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{batchResults.filter((r) => !r.error).length} embeds generated</span>
                <button onClick={copyAllBatch} className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white">
                  {batchCopied ? "Copied!" : "Copy All"}
                </button>
              </div>
            )}
            <div className="max-h-[600px] overflow-y-auto space-y-4">
              {batchResults.map((r, i) => (
                <div key={i} className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] overflow-hidden">
                  {r.error ? (
                    <div className="p-4 text-sm text-red-400">{r.url} — {r.error}</div>
                  ) : (
                    <>
                      {r.type === "video" && (
                        <div className="relative aspect-video bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`https://img.youtube.com/vi/${r.id}/${thumbnailQuality}.jpg`} alt={r.title} className="h-full w-full object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600/90">
                              <svg className="ml-0.5 h-4 w-4 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between px-3 py-2 border-t border-[var(--card-border)]">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{r.title}</p>
                          {r.type === "playlist" && (
                            <span className="text-[10px] font-semibold text-[var(--accent)]">Playlist</span>
                          )}
                        </div>
                        <button onClick={() => copyToClipboard(r.html)}
                          className="ml-2 rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white">Copy</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
