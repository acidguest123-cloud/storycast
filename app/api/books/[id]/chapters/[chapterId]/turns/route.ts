import { NextResponse } from "next/server";
import { z } from "zod";
import { findBook } from "@/lib/store";
import { segmentDialogue } from "@/lib/ingest";
export async function GET(request: Request, { params }: { params: Promise<{ id: string; chapterId: string }> }) {
  const { id, chapterId } = await params; const book = await findBook(id); const chapter = book?.chapters.find(c => c.id === chapterId);
  if (!book || !chapter) return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  const { searchParams } = new URL(request.url); const parsed = z.coerce.number().int().min(0).max(10000).safeParse(searchParams.get("from") ?? "0");
  if (!parsed.success) return NextResponse.json({ error: "Invalid turn index" }, { status: 400 });
  const turns = segmentDialogue(chapter.text, book.characters);
  return NextResponse.json({ total: turns.length, from: parsed.data, turns: turns.slice(parsed.data, parsed.data + 8) });
}
