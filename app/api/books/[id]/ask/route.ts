import { NextResponse } from "next/server";
import { z } from "zod";
import { answer } from "@/lib/ai";
import { segmentDialogue } from "@/lib/ingest";
import { findBook, saveBook } from "@/lib/store";
const inputSchema = z.object({ question: z.string().trim().min(1).max(1000), chapterIndex: z.number().int().min(0), turnIndex: z.number().int().min(0).optional(), allowSpoilers: z.boolean().default(false) });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const body = inputSchema.safeParse(await request.json().catch(() => null)); if (!body.success) return NextResponse.json({ error: "Question and chapter are required." }, { status: 400 });
  const data = body.data; const chapter = book.chapters[data.chapterIndex]; if (!chapter) return NextResponse.json({ error: "Chapter not found" }, { status: 400 });
  const prior = book.chapters.slice(0, data.chapterIndex).map(c => c.text).join("\n\n");
  const current = data.allowSpoilers ? book.chapters.slice(data.chapterIndex).map(c => c.text).join("\n\n") : segmentDialogue(chapter.text, book.characters).slice(0, data.turnIndex ?? 0).map(t => t.text).join(" ");
  const response = await answer(data.question, `${prior}\n\n${current}`, data.allowSpoilers);
  book.questions.push({ question: data.question, answer: response, at: new Date().toISOString() }); await saveBook(book);
  return NextResponse.json({ answer: response });
}
