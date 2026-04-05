import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.SCREENSHOT_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'SCREENSHOT_API_KEY not configured' }, { status: 500 });
  }

  try {
    const res = await fetch(`https://api.screenshotone.com/usage?access_key=${apiKey}`);
    if (!res.ok) {
      return NextResponse.json({ error: `Usage API returned ${res.status}` }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-cache' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: `Failed to fetch usage: ${message}` }, { status: 500 });
  }
}
