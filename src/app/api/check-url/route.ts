import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const { url } = await request.json();
  if (!url || typeof url !== "string") {
    return NextResponse.json({ valid: false, error: "No URL provided" });
  }
  try {
    const response = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
    });
    return NextResponse.json({ valid: response.ok, status: response.status });
  } catch {
    try {
      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(5000),
      });
      return NextResponse.json({ valid: response.ok, status: response.status });
    } catch (err) {
      return NextResponse.json({
        valid: false,
        error: err instanceof Error ? err.message : "Unreachable",
      });
    }
  }
}
