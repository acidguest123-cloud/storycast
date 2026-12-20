import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { PDFParse } from "pdf-parse";
import { fallbackCharacters, pdfHash, splitChapters } from "@/lib/ingest";
import { profileCharacters } from "@/lib/ai";
import { findByHash, listBooks, saveBook } from "@/lib/store";
import type { Book } from "@/lib/types";
export const runtime = "nodejs";
export async function GET() { return NextResponse.json(await listBooks()); }
export async function POST(request: Request) {
  try {
    const data = await request.formData(); const file = data.get("file");
    const validated = z.instanceof(File).refine(f => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"), "Upload a PDF").refine(f => f.size <= 4 * 1024 * 1024, "PDF must be under 4 MB for this upload route").safeParse(file);
    if (!validated.success) return NextResponse.json({ error: validated.error.issues[0]?.message ?? "Choose a PDF file." }, { status: 400 });
    const bytes = new Uint8Array(await validated.data.arrayBuffer()); const hash = pdfHash(bytes);
    const existing = await findByHash(hash); if (existing) return NextResponse.json({ book: existing, deduplicated: true });
    const parser = new PDFParse({ data: bytes });
    let text = "";
    try { const result = await parser.getText(); text = typeof result === "string" ? result : result.text; } finally { await parser.destroy(); }
    if (!text.trim()) return NextResponse.json({ error: "No selectable text was found in this PDF." }, { status: 422 });
    const chapters = splitChapters(text); const excerpt = chapters.slice(0, 2).map(c => c.text).join("\n").slice(0, 12000);
    const profiled = await profileCharacters(excerpt);
    const characters = profiled.length ? profiled : fallbackCharacters(excerpt);
    const title = String(data.get("title") || validated.data.name.replace(/\.pdf$/i, "")).slice(0, 160);
    const book: Book = { id: randomUUID(), hash, title, addedAt: new Date().toISOString(), chapters, characters, progress: 0, currentChapter: 0, questions: [], discussion: [], quizzes: [] };
    await saveBook(book); return NextResponse.json({ book, deduplicated: false }, { status: 201 });
  } catch (error) { console.error("Book ingestion failed", error); return NextResponse.json({ error: "The PDF could not be processed. Try a smaller text-based PDF." }, { status: 500 }); }
}
