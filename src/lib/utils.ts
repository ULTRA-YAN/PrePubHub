export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export interface YouTubeInfo {
  type: "video" | "playlist";
  id: string;
}

export function extractYouTubeInfo(url: string): YouTubeInfo | null {
  const videoId = extractYouTubeId(url);
  if (videoId) return { type: "video", id: videoId };
  const playlistMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (playlistMatch) return { type: "playlist", id: playlistMatch[1] };
  return null;
}

export function parseStartTime(input: string): number | undefined {
  if (!input.trim()) return undefined;
  const parts = input.trim().split(":");
  if (parts.length === 2) return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  const num = parseInt(input);
  return isNaN(num) ? undefined : num;
}
