import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const apiKey = process.env.SCREENSHOT_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'SCREENSHOT_API_KEY not configured' }, { status: 500 });
  }

  const { searchParams } = req.nextUrl;
  let url = searchParams.get('url');
  if (!url) {
    return NextResponse.json({ error: "Missing 'url' parameter" }, { status: 400 });
  }

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  const width = searchParams.get('width') || '1280';
  const height = searchParams.get('height') || '800';
  const fullPage = searchParams.get('fullPage') || 'false';
  const delay = searchParams.get('delay') || '2';
  const darkMode = searchParams.get('darkMode') || 'false';
  const format = searchParams.get('format') || 'webp';

  let apiFormat: string;
  if (format === 'jpg' || format === 'jpeg') apiFormat = 'jpeg';
  else if (format === 'avif') apiFormat = 'avif';
  else if (format === 'webp') apiFormat = 'webp';
  else apiFormat = 'png';

  const params = new URLSearchParams({
    access_key: apiKey,
    url,
    viewport_width: width,
    viewport_height: height,
    full_page: fullPage,
    delay,
    dark_mode: darkMode,
    format: apiFormat,
    block_ads: 'true',
    block_cookie_banners: 'true',
    block_chats: 'true',
    ignore_host_errors: 'true',
    cache: 'true',
    cache_ttl: '86400',
  });

  try {
    const response = await fetch(`https://api.screenshotone.com/take?${params.toString()}`);
    if (!response.ok) {
      return NextResponse.json({ error: `Screenshot API returned ${response.status}` }, { status: response.status });
    }

    const contentType = response.headers.get('content-type') || `image/${apiFormat}`;
    const imageBuffer = await response.arrayBuffer();

    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '').split('.')[0];
    const path = urlObj.pathname.replace(/\//g, '-').replace(/^-|-$/g, '') || 'homepage';
    const ext = format === 'jpeg' ? 'jpg' : format;
    const filename = `${domain}-${path}.${ext}`;

    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: `Screenshot failed: ${message}` }, { status: 500 });
  }
}
