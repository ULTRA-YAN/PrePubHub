'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { normalizeUrl, filenameFromUrl, formatBytes, estimateFileSize, convertImage, generateAltTextFromUrl, generateAltTextFromFilename } from '@/lib/screenshot-utils';
import { copyToClipboard } from '@/lib/utils';
import CropTool from '@/components/screenshot/CropTool';
import AnnotationCanvas from '@/components/screenshot/AnnotationCanvas';

interface Screenshot {
  url: string; filename: string; status: 'loading' | 'ready' | 'error';
  blobUrl?: string; originalBlob?: Blob; error?: string;
  convertedUrls?: Record<string, string>; altText?: string;
}
interface UploadedImage {
  name: string; originalName: string; blobUrl: string; blob: Blob;
  size: number; type: string; convertedUrls?: Record<string, string>;
}
interface AltTextImage {
  name: string; blobUrl: string; blob: Blob; size: number; type: string; altText: string;
}
interface SavedList { id: string; name: string; urls: string[]; createdAt: number; }
interface CompareResult { desktop: Screenshot | null; mobile: Screenshot | null; }

const ALL_FORMATS = ['webp', 'png', 'jpg', 'avif'];

export default function ScreenshotPage() {
  const [tab, setTab] = useState<'capture' | 'convert' | 'alttext'>('capture');

  // Capture state
  const [urls, setUrls] = useState('');
  const [fullPage, setFullPage] = useState(false);
  const [width, setWidth] = useState('1280');
  const [delay, setDelay] = useState('2');
  const [format, setFormat] = useState('webp');
  const [results, setResults] = useState<Screenshot[]>([]);
  const [capturing, setCapturing] = useState(false);
  const [convertingIdx, setConvertingIdx] = useState<number | null>(null);

  // Converter state
  const [uploads, setUploads] = useState<UploadedImage[]>([]);
  const [convertingUploadIdx, setConvertingUploadIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Alt text state
  const [altUploads, setAltUploads] = useState<AltTextImage[]>([]);
  const altFileInputRef = useRef<HTMLInputElement>(null);

  // Usage
  const [usage, setUsage] = useState<{ total: number; used: number; available: number } | null>(null);

  // Saved Lists (F2)
  const [savedLists, setSavedLists] = useState<SavedList[]>([]);
  const [showSavedLists, setShowSavedLists] = useState(false);
  const [saveListName, setSaveListName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  // Comparison (F1)
  const [comparing, setComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<CompareResult>({ desktop: null, mobile: null });
  const [compareSlider, setCompareSlider] = useState(50);

  // Annotation / Crop (F3, F4)
  const [annotatingIdx, setAnnotatingIdx] = useState<number | null>(null);
  const [croppingIdx, setCroppingIdx] = useState<number | null>(null);

  const fetchUsage = useCallback(async () => {
    try { const r = await fetch('/api/usage'); if (r.ok) { const d = await r.json(); setUsage(d); } } catch {}
  }, []);

  useEffect(() => {
    fetchUsage();
    const stored = localStorage.getItem('prepubhub-screenshot-lists');
    if (stored) try { setSavedLists(JSON.parse(stored)); } catch {}
  }, [fetchUsage]);

  // ── Capture ──
  const captureUrls = async (urlList: string[], opts?: { w?: string }) => {
    const captureWidth = opts?.w || width;
    const items: Screenshot[] = urlList.map(url => ({ url: normalizeUrl(url), filename: filenameFromUrl(url, format), status: 'loading' }));
    return Promise.all(items.map(async (item) => {
      try {
        const params = new URLSearchParams({ url: item.url, width: captureWidth, fullPage: String(fullPage), delay, darkMode: 'false', format });
        const res = await fetch(`/api/screenshot?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        return { ...item, status: 'ready' as const, blobUrl: URL.createObjectURL(blob), originalBlob: blob, altText: generateAltTextFromUrl(item.url) };
      } catch (err: unknown) { return { ...item, status: 'error' as const, error: err instanceof Error ? err.message : 'Failed' }; }
    }));
  };

  const capture = async () => {
    const urlList = urls.split('\n').map(u => u.trim()).filter(u => u.length > 0);
    if (!urlList.length) return;
    setCapturing(true);
    setResults(urlList.map(url => ({ url: normalizeUrl(url), filename: filenameFromUrl(url, format), status: 'loading' })));
    const updated = await captureUrls(urlList);
    setResults(updated);
    setCapturing(false);
    fetchUsage();
  };

  // ── Compare (F1) ──
  const compare = async () => {
    const urlList = urls.split('\n').map(u => u.trim()).filter(u => u.length > 0);
    if (urlList.length !== 1) return;
    setComparing(true);
    setCompareResult({ desktop: null, mobile: null });
    const [desktopResults, mobileResults] = await Promise.all([
      captureUrls(urlList, { w: '1280' }),
      captureUrls(urlList, { w: '375' }),
    ]);
    setCompareResult({ desktop: desktopResults[0], mobile: mobileResults[0] });
    setComparing(false);
    fetchUsage();
  };

  // ── Saved Lists (F2) ──
  const saveCurrentList = () => {
    if (!saveListName.trim() || !urls.trim()) return;
    const newList: SavedList = { id: Date.now().toString(36), name: saveListName.trim(), urls: urls.split('\n').filter(u => u.trim()), createdAt: Date.now() };
    const updated = [newList, ...savedLists].slice(0, 20);
    setSavedLists(updated);
    localStorage.setItem('prepubhub-screenshot-lists', JSON.stringify(updated));
    setShowSaveInput(false);
    setSaveListName('');
  };

  const loadList = (list: SavedList) => setUrls(list.urls.join('\n'));
  const recaptureList = (list: SavedList) => { setUrls(list.urls.join('\n')); setTimeout(capture, 100); };
  const deleteList = (id: string) => {
    const updated = savedLists.filter(l => l.id !== id);
    setSavedLists(updated);
    localStorage.setItem('prepubhub-screenshot-lists', JSON.stringify(updated));
  };

  const handleConvert = async (index: number, toFormat: string) => {
    const r = results[index];
    if (!r.originalBlob) return;
    if (r.convertedUrls?.[toFormat]) {
      const ext = toFormat === 'jpeg' ? 'jpg' : toFormat;
      const a = document.createElement('a'); a.href = r.convertedUrls[toFormat]; a.download = r.filename.replace(/\.\w+$/, `.${ext}`); a.click();
      return;
    }
    setConvertingIdx(index);
    try {
      const converted = await convertImage(r.originalBlob, toFormat);
      const convertedUrl = URL.createObjectURL(converted);
      setResults(prev => prev.map((item, i) => i !== index ? item : { ...item, convertedUrls: { ...(item.convertedUrls || {}), [toFormat]: convertedUrl } }));
      const ext = toFormat === 'jpeg' ? 'jpg' : toFormat;
      const a = document.createElement('a'); a.href = convertedUrl; a.download = r.filename.replace(/\.\w+$/, `.${ext}`); a.click();
    } catch {}
    setConvertingIdx(null);
  };

  const downloadAll = () => {
    results.filter(r => r.blobUrl).forEach(r => { const a = document.createElement('a'); a.href = r.blobUrl!; a.download = r.filename; a.click(); });
  };

  // Image converter
  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newUploads: UploadedImage[] = [];
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      newUploads.push({ name: file.name, originalName: file.name, blobUrl: URL.createObjectURL(file), blob: file, size: file.size, type: file.type });
    });
    setUploads(prev => [...prev, ...newUploads]);
  }, []);

  const handleUploadConvert = async (index: number, toFormat: string) => {
    const u = uploads[index];
    if (u.convertedUrls?.[toFormat]) {
      const ext = toFormat === 'jpeg' ? 'jpg' : toFormat;
      const a = document.createElement('a'); a.href = u.convertedUrls[toFormat]; a.download = u.name.replace(/\.\w+$/, `.${ext}`); a.click();
      return;
    }
    setConvertingUploadIdx(index);
    try {
      const converted = await convertImage(u.blob, toFormat);
      const convertedUrl = URL.createObjectURL(converted);
      setUploads(prev => prev.map((item, i) => i !== index ? item : { ...item, convertedUrls: { ...(item.convertedUrls || {}), [toFormat]: convertedUrl } }));
      const ext = toFormat === 'jpeg' ? 'jpg' : toFormat;
      const a = document.createElement('a'); a.href = convertedUrl; a.download = u.name.replace(/\.\w+$/, `.${ext}`); a.click();
    } catch {}
    setConvertingUploadIdx(null);
  };

  // Alt text
  const handleAltFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const items: AltTextImage[] = [];
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      items.push({ name: file.name, blobUrl: URL.createObjectURL(file), blob: file, size: file.size, type: file.type, altText: generateAltTextFromFilename(file.name) });
    });
    setAltUploads(prev => [...prev, ...items]);
  }, []);

  const getConvertFormats = (mimeType: string) => {
    const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') || '';
    return ALL_FORMATS.filter(f => f !== ext);
  };

  const captureFormats = ALL_FORMATS.filter(f => f !== (format === 'jpeg' ? 'jpg' : format));
  const sizeEstimate = estimateFileSize(format, width, fullPage);
  const singleUrl = urls.split('\n').filter(u => u.trim()).length === 1;

  const tabBtn = (id: typeof tab, label: string) => (
    <button key={id} onClick={() => setTab(id)}
      className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === id ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`}>{label}</button>
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">ScreenShooter</h1>
        {usage && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[var(--muted)]">{usage.used.toLocaleString()} / {usage.total.toLocaleString()}</span>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--card-border)]">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${Math.min(100, (usage.used / usage.total) * 100)}%` }} />
            </div>
            <span className="font-medium text-[var(--accent)]">{usage.available.toLocaleString()} left</span>
          </div>
        )}
      </div>

      <div className="mb-6 flex gap-1 rounded-lg bg-[var(--card)] p-1 w-fit border border-[var(--card-border)]">
        {tabBtn('capture', 'Capture')}
        {tabBtn('convert', 'Convert')}
        {tabBtn('alttext', 'Alt Text')}
      </div>

      {/* ── CAPTURE TAB ── */}
      {tab === 'capture' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6">
            <label className="mb-1.5 block text-sm font-medium">URLs (one per line)</label>
            <textarea value={urls} onChange={e => setUrls(e.target.value)} rows={4}
              placeholder={'intercom.com/pricing\nzendesk.com/pricing'}
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none resize-y" />

            {/* Options bar */}
            <div className="mt-4 flex flex-wrap items-end gap-4 rounded-lg bg-[var(--background)] p-4 border border-[var(--card-border)]">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={fullPage} onChange={e => setFullPage(e.target.checked)} className="accent-[var(--accent)]" />Full page
              </label>
              <label className="text-xs font-semibold uppercase text-[var(--muted)] flex flex-col gap-1">Format
                <select value={format} onChange={e => setFormat(e.target.value)} className="rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]">
                  <option value="webp">WebP</option><option value="png">PNG</option><option value="jpeg">JPG</option><option value="avif">AVIF</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase text-[var(--muted)] flex flex-col gap-1">Width
                <select value={width} onChange={e => setWidth(e.target.value)} className="rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]">
                  <option value="1280">1280px</option><option value="1440">1440px</option><option value="1920">1920px</option><option value="375">375px</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase text-[var(--muted)] flex flex-col gap-1">Delay
                <select value={delay} onChange={e => setDelay(e.target.value)} className="rounded-md border border-[var(--card-border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]">
                  <option value="1">1s</option><option value="2">2s</option><option value="3">3s</option><option value="5">5s</option>
                </select>
              </label>
              <span className="rounded-md bg-[var(--accent)]/10 border border-[var(--accent)]/20 px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">~{sizeEstimate}</span>
            </div>

            {/* Action buttons */}
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={capture} disabled={capturing || !urls.trim()}
                className="rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent)]/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                {capturing ? <><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Capturing...</> : 'Capture screenshots'}
              </button>
              {singleUrl && (
                <button onClick={compare} disabled={comparing || !urls.trim()}
                  className="rounded-lg border border-[var(--card-border)] px-4 py-2.5 text-sm font-medium hover:border-[var(--accent)] flex items-center gap-2">
                  {comparing ? <><span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--accent)]" />Comparing...</> : 'Compare Desktop vs Mobile'}
                </button>
              )}
              {urls.trim() && (
                <button onClick={() => setShowSaveInput(!showSaveInput)}
                  className="rounded-lg border border-[var(--card-border)] px-4 py-2.5 text-sm font-medium hover:border-[var(--accent)]">
                  Save List
                </button>
              )}
            </div>

            {/* Save list name input */}
            {showSaveInput && (
              <div className="mt-3 flex gap-2">
                <input type="text" value={saveListName} onChange={e => setSaveListName(e.target.value)} placeholder="List name..."
                  className="flex-1 rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
                  onKeyDown={e => { if (e.key === 'Enter') saveCurrentList(); }} />
                <button onClick={saveCurrentList} className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white">Save</button>
              </div>
            )}
          </div>

          {/* Saved Lists (F2) */}
          {savedLists.length > 0 && (
            <div>
              <button onClick={() => setShowSavedLists(!showSavedLists)}
                className="flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
                <svg className={`h-4 w-4 transition-transform ${showSavedLists ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
                Saved Lists ({savedLists.length})
              </button>
              {showSavedLists && (
                <div className="mt-3 space-y-2">
                  {savedLists.map(list => (
                    <div key={list.id} className="group flex items-center justify-between rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-4 py-2">
                      <div>
                        <p className="text-sm font-medium">{list.name}</p>
                        <p className="text-xs text-[var(--muted)]">{list.urls.length} URLs</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => loadList(list)} className="rounded border border-[var(--card-border)] px-2 py-1 text-xs hover:border-[var(--accent)]">Load</button>
                        <button onClick={() => recaptureList(list)} className="rounded bg-[var(--accent)] px-2 py-1 text-xs text-white">Recapture</button>
                        <button onClick={() => deleteList(list.id)} className="opacity-0 group-hover:opacity-100 text-[var(--muted)] hover:text-red-400 text-sm transition-all">x</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Compare Results (F1) */}
          {(compareResult.desktop || compareResult.mobile) && (
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold">Comparison: Desktop (1280px) vs Mobile (375px)</span>
                <input type="range" min={10} max={90} value={compareSlider} onChange={e => setCompareSlider(Number(e.target.value))} className="w-32 accent-[var(--accent)]" />
              </div>
              <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: '16/10' }}>
                {compareResult.mobile?.blobUrl && (
                  <img src={compareResult.mobile.blobUrl} alt="Mobile" className="absolute inset-0 h-full w-full object-cover object-left" />
                )}
                {compareResult.desktop?.blobUrl && (
                  <div className="absolute inset-0 overflow-hidden" style={{ width: `${compareSlider}%` }}>
                    <img src={compareResult.desktop.blobUrl} alt="Desktop" className="h-full object-cover object-left" style={{ width: `${100 / (compareSlider / 100)}%` }} />
                  </div>
                )}
                <div className="absolute top-0 bottom-0" style={{ left: `${compareSlider}%`, width: 3, background: '#7c3aed', transform: 'translateX(-50%)' }} />
                <div className="absolute top-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[10px] text-white font-semibold">Desktop</div>
                <div className="absolute top-2 right-2 rounded bg-black/60 px-2 py-0.5 text-[10px] text-white font-semibold">Mobile</div>
              </div>
            </div>
          )}

          {/* Capture Results */}
          {results.length > 0 && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">Results</span>
                  <span className="rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                    {results.filter(r => r.status === 'ready').length} / {results.length}
                  </span>
                </div>
                {results.some(r => r.blobUrl) && (
                  <button onClick={downloadAll} className="rounded-lg border border-[var(--card-border)] bg-[var(--card)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">Download all</button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((r, i) => (
                  <div key={i} className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)]">
                    <div className="aspect-video bg-[var(--background)] flex items-center justify-center overflow-hidden border-b border-[var(--card-border)]">
                      {r.status === 'loading' && <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[var(--card-border)] border-t-[var(--accent)]" />}
                      {r.status === 'error' && <span className="text-xs text-red-400">{r.error}</span>}
                      {r.status === 'ready' && r.blobUrl && <img src={r.blobUrl} alt={r.filename} className="h-full w-full object-cover" />}
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="text-sm font-semibold truncate">{r.filename}</div>
                      <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                        <span className="truncate flex-1">{r.url}</span>
                        {r.originalBlob && <span className="font-semibold text-[var(--accent)]">{formatBytes(r.originalBlob.size)}</span>}
                      </div>
                      {r.altText && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold uppercase text-[var(--accent)]">Alt text</span>
                            <span className={`text-[10px] font-medium ${r.altText.length >= 80 && r.altText.length <= 120 ? 'text-green-500' : 'text-red-400'}`}>{r.altText.length}</span>
                          </div>
                          <div className="flex gap-1">
                            <input type="text" value={r.altText} onChange={e => setResults(prev => prev.map((item, idx) => idx !== i ? item : { ...item, altText: e.target.value }))}
                              className="flex-1 rounded border border-[var(--card-border)] bg-[var(--background)] px-2 py-1 text-xs focus:border-[var(--accent)] focus:outline-none" />
                            <button onClick={() => copyToClipboard(r.altText!)} className="rounded border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2 py-1 text-[10px] font-semibold text-[var(--accent)]">Copy</button>
                          </div>
                        </div>
                      )}
                      {r.blobUrl && (
                        <div className="flex flex-wrap gap-1.5">
                          <a href={r.blobUrl} download={r.filename} className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-white">.{format === 'jpeg' ? 'jpg' : format}</a>
                          {captureFormats.map(f => (
                            <button key={f} onClick={() => handleConvert(i, f === 'jpg' ? 'jpeg' : f)} disabled={convertingIdx === i}
                              className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">.{f}</button>
                          ))}
                          <button onClick={() => setAnnotatingIdx(i)} className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">Annotate</button>
                          <button onClick={() => setCroppingIdx(i)} className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">Crop</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CONVERT TAB ── */}
      {tab === 'convert' && (
        <div className="space-y-6">
          <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--card-border)] bg-[var(--card)] p-12 text-center hover:border-[var(--accent)]">
            <svg className="mb-3 h-10 w-10 text-[var(--muted)]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm font-medium">Drop images here or click to upload</p>
            <p className="mt-1 text-xs text-[var(--muted)]">PNG, JPG, WebP, AVIF, SVG, GIF, BMP, TIFF</p>
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={e => { handleFiles(e.target.files); if (e.target) e.target.value = ''; }} className="hidden" />
          </div>
          {uploads.map((u, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4">
              <div className="h-12 w-16 flex-shrink-0 overflow-hidden rounded-md border border-[var(--card-border)]">
                <img src={u.blobUrl} alt={u.name} className="h-full w-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{u.name}</p>
                <p className="text-xs text-[var(--muted)]">{formatBytes(u.size)} · {u.type.split('/')[1]?.toUpperCase()}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {getConvertFormats(u.type).map(f => (
                    <button key={f} onClick={() => handleUploadConvert(i, f === 'jpg' ? 'jpeg' : f)} disabled={convertingUploadIdx === i}
                      className="rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">.{f}</button>
                  ))}
                </div>
              </div>
              <button onClick={() => setUploads(prev => prev.filter((_, idx) => idx !== i))} className="text-[var(--muted)] hover:text-red-400 text-lg">x</button>
            </div>
          ))}
        </div>
      )}

      {/* ── ALT TEXT TAB ── */}
      {tab === 'alttext' && (
        <div className="space-y-6">
          <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleAltFiles(e.dataTransfer.files); }}
            onClick={() => altFileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--card-border)] bg-[var(--card)] p-12 text-center hover:border-[var(--accent)]">
            <svg className="mb-3 h-10 w-10 text-[var(--muted)]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
            <p className="text-sm font-medium">Drop images to generate alt text</p>
            <p className="mt-1 text-xs text-[var(--muted)]">80–120 characters recommended</p>
            <input ref={altFileInputRef} type="file" accept="image/*" multiple onChange={e => { handleAltFiles(e.target.files); if (e.target) e.target.value = ''; }} className="hidden" />
          </div>
          {altUploads.length > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{altUploads.length} image{altUploads.length > 1 ? 's' : ''}</span>
              <button onClick={() => { const all = altUploads.map(u => `${u.name}: ${u.altText}`).join('\n'); copyToClipboard(all); }}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white">Copy all</button>
            </div>
          )}
          {altUploads.map((u, i) => (
            <div key={i} className="flex items-start gap-4 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4">
              <div className="h-14 w-18 flex-shrink-0 overflow-hidden rounded-md border border-[var(--card-border)]">
                <img src={u.blobUrl} alt={u.altText} className="h-full w-full object-cover" />
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold truncate">{u.name}</p>
                  <span className={`text-[10px] font-semibold ${u.altText.length >= 80 && u.altText.length <= 120 ? 'text-green-500' : 'text-red-400'}`}>
                    {u.altText.length} chars
                  </span>
                </div>
                <div className="flex gap-2">
                  <input type="text" value={u.altText} onChange={e => setAltUploads(prev => prev.map((item, idx) => idx !== i ? item : { ...item, altText: e.target.value }))}
                    className="flex-1 rounded-md border border-[var(--card-border)] bg-[var(--background)] px-2.5 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none" />
                  <button onClick={() => copyToClipboard(u.altText)} className="rounded-md border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)]">Copy</button>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--card-border)]">
                  <div className={`h-full rounded-full transition-all ${u.altText.length >= 80 && u.altText.length <= 120 ? 'bg-green-500' : u.altText.length < 80 ? 'bg-[var(--accent)]' : 'bg-red-400'}`}
                    style={{ width: `${Math.min(100, (u.altText.length / 120) * 100)}%` }} />
                </div>
              </div>
              <button onClick={() => setAltUploads(prev => prev.filter((_, idx) => idx !== i))} className="text-[var(--muted)] hover:text-red-400 text-lg mt-1">x</button>
            </div>
          ))}
        </div>
      )}

      {/* ── Annotation Modal (F3) ── */}
      {annotatingIdx !== null && results[annotatingIdx]?.blobUrl && (
        <AnnotationCanvas
          imageBlobUrl={results[annotatingIdx].blobUrl!}
          onSave={(blob) => {
            const newUrl = URL.createObjectURL(blob);
            setResults(prev => prev.map((r, i) => i !== annotatingIdx ? r : { ...r, blobUrl: newUrl, originalBlob: blob }));
            setAnnotatingIdx(null);
          }}
          onClose={() => setAnnotatingIdx(null)}
        />
      )}

      {/* ── Crop Modal (F4) ── */}
      {croppingIdx !== null && results[croppingIdx]?.blobUrl && (
        <CropTool
          imageBlobUrl={results[croppingIdx].blobUrl!}
          onCrop={(blob) => {
            const newUrl = URL.createObjectURL(blob);
            setResults(prev => prev.map((r, i) => i !== croppingIdx ? r : { ...r, blobUrl: newUrl, originalBlob: blob }));
            setCroppingIdx(null);
          }}
          onClose={() => setCroppingIdx(null)}
        />
      )}
    </div>
  );
}
