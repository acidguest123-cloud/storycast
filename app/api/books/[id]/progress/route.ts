import { NextResponse } from "next/server";
import { z } from "zod";
import { findBook, saveBook } from "@/lib/store";
const schema = z.object({ chapterIndex: z.number().int().min(0), progress: z.number().min(0).max(1) });
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success || parsed.data.chapterIndex >= book.chapters.length) return NextResponse.json({ error: "Invalid progress" }, { status: 400 });
  book.currentChapter = parsed.data.chapterIndex; book.progress = (parsed.data.chapterIndex + parsed.data.progress) / book.chapters.length; await saveBook(book); return NextResponse.json({ ok: true });
}
