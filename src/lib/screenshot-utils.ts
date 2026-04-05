export function normalizeUrl(raw: string): string {
  let url = raw.trim();
  if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;
  return url;
}

export function filenameFromUrl(url: string, format: string): string {
  try {
    const u = new URL(normalizeUrl(url));
    const domain = u.hostname.replace('www.', '').split('.')[0];
    const path = u.pathname.replace(/\//g, '-').replace(/^-|-$/g, '') || 'homepage';
    const ext = format === 'jpeg' ? 'jpg' : format;
    return `${domain}-${path}.${ext}`;
  } catch { return `screenshot.${format}`; }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

export function estimateFileSize(format: string, width: string, fullPage: boolean): string {
  const w = parseInt(width);
  const pixelCount = w * 800;
  const fullPageMultiplier = fullPage ? 3.5 : 1;
  const bpp: Record<string, number> = { webp: 0.35, avif: 0.25, png: 1.8, jpeg: 0.55 };
  const rate = bpp[format] || bpp['webp'];
  return formatBytes(pixelCount * rate * fullPageMultiplier);
}

export async function convertImage(blob: Blob, toFormat: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      let mimeType: string;
      if (toFormat === 'jpg' || toFormat === 'jpeg') mimeType = 'image/jpeg';
      else if (toFormat === 'avif') mimeType = 'image/avif';
      else if (toFormat === 'svg') mimeType = 'image/png';
      else mimeType = `image/${toFormat}`;
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error('Conversion failed')),
        mimeType,
        0.92
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(blob);
  });
}

export function generateAltTextFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const domain = u.hostname.replace('www.', '');
    const brandName = domain.split('.')[0];
    const brand = brandName.charAt(0).toUpperCase() + brandName.slice(1);
    const pathParts = u.pathname.split('/').filter(Boolean);
    const descriptions: Record<string, string> = {
      pricing: `${brand} pricing page displaying subscription tiers, plan comparisons, and billing options`,
      features: `${brand} features overview highlighting core product capabilities and key differentiators`,
      about: `${brand} about page introducing the company mission, founding story, and leadership team`,
      contact: `${brand} contact page with support inquiry form, office locations, and service channels`,
      blog: `${brand} blog listing recent articles, featured posts, and content categories`,
      docs: `${brand} documentation hub with technical guides, tutorials, and API reference`,
      login: `${brand} login screen with email and password fields and social sign-in buttons`,
      signup: `${brand} registration page with account creation form and plan selection`,
      integrations: `${brand} integrations directory showing available third-party app connections`,
      careers: `${brand} careers page listing open roles, culture highlights, and employee benefits`,
    };
    for (const part of pathParts) {
      const lower = part.toLowerCase();
      if (descriptions[lower]) {
        let alt = descriptions[lower];
        if (alt.length > 120) alt = alt.slice(0, 117) + '...';
        return alt;
      }
    }
    if (pathParts.length > 0) {
      const pageName = pathParts[pathParts.length - 1].replace(/[-_]/g, ' ');
      let alt = `${brand} ${pageName} page showing site content, navigation menu, and main call-to-action sections`;
      if (alt.length > 120) alt = alt.slice(0, 117) + '...';
      return alt;
    }
    return `${brand} homepage displaying hero banner, product overview, navigation bar, and featured content sections`;
  } catch {
    return `Webpage screenshot showing site layout with navigation, hero section, main content, and footer`;
  }
}

export function generateAltTextFromFilename(filename: string): string {
  const nameWithoutExt = filename.replace(/\.\w+$/, '');
  const words = nameWithoutExt.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim();
  const capitalized = words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
  let alt = `${capitalized} — showing visual content, layout details, and key elements for accessibility context`;
  if (alt.length < 80) alt += `, suitable for web publishing and screen readers`;
  if (alt.length > 120) alt = alt.slice(0, 117) + '...';
  return alt;
}
