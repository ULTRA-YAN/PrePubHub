import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are a precise HTML table generator for Webflow blog articles.
Given tabular data (as a screenshot, text, CSV, Markdown, or other format), extract ALL data and output HTML using this EXACT format. Match this structure precisely — inline styles, no classes, no wrapper divs.
TEMPLATE:
<table style="width:100%; text-align: left; border-collapse: collapse;">
  <tr style="border-bottom: 1px solid #d3d3d3;">
    <td style="padding: 8px; width: 20%; vertical-align: top; font-weight: 600;">Feature</td>
    <td style="padding: 8px; width: 50%; vertical-align: top; font-weight: 600;">Key Inclusions</td>
    <td style="padding: 8px; width: 15%; vertical-align: top; font-weight: 600;">Price</td>
    <td style="padding: 8px; width: 15%; vertical-align: top; font-weight: 600;">Rating</td>
  </tr>
  <tr style="border-bottom: 1px solid #d3d3d3;">
    <td style="padding: 8px; vertical-align: top;">Feature name</td>
    <td style="padding: 8px; vertical-align: top;">Longer descriptive text goes here</td>
    <td style="padding: 8px; vertical-align: top;">$49/mo</td>
    <td style="padding: 8px; vertical-align: top;">4.5</td>
  </tr>
</table>
COLUMN WIDTH RULES — this is critical:
Assign widths based on the TYPE of content in each column. Analyze the data in the column, not just the header.
- NARROW (12%-18%): Columns with short values like prices, ratings, numbers, yes/no, checkmarks, single words, plan names. These should be only slightly wider than the header text itself.
- MEDIUM (20%-30%): Columns with labels, feature names, platform names, short phrases (1-5 words per cell).
- WIDE (35%-55%): Columns with descriptive text, sentences, lists, explanations, or anything where cells contain 6+ words. Give these the most room so text stays within 2 lines max.
All column widths must add up to 100%.
When in doubt, give more space to the column with the longest cell content and less to the column with the shortest.
FORMATTING RULES:
1. The FIRST row is ALWAYS the header row. Every <td> in the header row MUST have the width style AND font-weight: 600. Header cells are ALWAYS bold, regardless of the source formatting.
2. All subsequent rows are data rows. Their <td> elements do NOT get width — just padding: 8px and vertical-align: top. ONLY add font-weight: 600 to data cells if those specific cells are bold in the original source.
3. EVERY <tr> gets: style="border-bottom: 1px solid #d3d3d3;"
4. The <table> tag gets exactly: style="width:100%; text-align: left; border-collapse: collapse;"
5. For checkmark/yes values use: ✔
6. For missing/no/dash values use: ✘
7. Do NOT use <thead>, <tbody>, <th>, or any classes or wrapper elements.
8. Preserve ALL original text content exactly as shown.
9. Output ONLY the raw HTML. No markdown, no backticks, no explanation, no comments.`;

interface GenerateRequest {
  inputType: "image" | "text" | "pdf";
  image?: string;
  mediaType?: string;
  text?: string;
  pdf?: string;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured" },
      { status: 500 }
    );
  }

  try {
    const body: GenerateRequest = await request.json();
    const { inputType } = body;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: SYSTEM_PROMPT,
    });

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (inputType === "image") {
      if (!body.image) {
        return NextResponse.json({ error: "No image provided" }, { status: 400 });
      }
      parts.push({
        inlineData: {
          mimeType: body.mediaType || "image/png",
          data: body.image,
        },
      });
      parts.push({ text: "Extract ALL tables from this screenshot. If there are multiple tables, output each as a separate <table> element separated by a blank line. Generate the HTML." });
    } else if (inputType === "pdf") {
      if (!body.pdf) {
        return NextResponse.json({ error: "No PDF provided" }, { status: 400 });
      }
      parts.push({
        inlineData: {
          mimeType: "application/pdf",
          data: body.pdf,
        },
      });
      parts.push({ text: "Extract ALL tables from this PDF. Output each as a separate <table> element separated by a blank line. Generate the HTML." });
    } else {
      if (!body.text) {
        return NextResponse.json({ error: "No text provided" }, { status: 400 });
      }
      parts.push({ text: `Convert this tabular data into the HTML table format:\n\n${body.text}` });
    }

    const result = await model.generateContent(parts);
    const response = result.response;
    let html = response.text();

    // Strip markdown code fences if Gemini wraps the output
    html = html.replace(/^```html?\n?/i, "").replace(/\n?```$/i, "").trim();

    return NextResponse.json({ html });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
