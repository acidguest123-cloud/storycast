import { NextResponse } from "next/server";
import { z } from "zod";
import { makeQuiz } from "@/lib/ai";
import { findBook, saveBook } from "@/lib/store";
const schema = z.object({ scope: z.enum(["chapter", "progress", "book"]), chapterIndex: z.number().int().nonnegative().default(0), focus: z.enum(["Plot & details", "Character motives", "Vocabulary", "Symbolism & rhetoric"]), difficulty: z.enum(["Gentle", "Balanced", "Stretch"]), count: z.number().int().min(3).max(10).default(5) });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: "Invalid quiz settings." }, { status: 400 }); const options = parsed.data;
  const chosen = options.scope === "chapter" ? [book.chapters[options.chapterIndex]] : options.scope === "progress" ? book.chapters.slice(0, Math.max(1, book.currentChapter + 1)) : book.chapters;
  const available = chosen.filter(Boolean); const stride = Math.max(1, Math.ceil(available.length / 16));
  const excerpts = available.filter((_, i) => i % stride === 0 || i === available.length - 1).map(c => `${c.title}\n${c.text.slice(0, 350)}\n...\n${c.text.slice(-250)}`).join("\n\n");
  const items = await makeQuiz(excerpts, options.count, options.focus, options.difficulty);
  return NextResponse.json({ items });
}
const scoreSchema = z.object({ score: z.number().int().min(0), total: z.number().int().min(1), title: z.string().max(100) });
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const parsed = scoreSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success || parsed.data.score > parsed.data.total) return NextResponse.json({ error: "Invalid score" }, { status: 400 });
  book.quizzes.push({ at: new Date().toISOString(), ...parsed.data }); await saveBook(book); return NextResponse.json({ ok: true });
}
