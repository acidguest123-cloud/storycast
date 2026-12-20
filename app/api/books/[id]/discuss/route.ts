import { NextResponse } from "next/server";
import { z } from "zod";
import { discussReply } from "@/lib/ai";
import { findBook, saveBook } from "@/lib/store";
const schema = z.object({ message: z.string().trim().min(1).max(2000), quote: z.string().max(500).optional() });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: "Write a discussion message." }, { status: 400 });
  const message = parsed.data.quote ? `${parsed.data.message}\n\n“${parsed.data.quote}”` : parsed.data.message;
  book.discussion.push({ role: "user", content: message, at: new Date().toISOString() });
  const context = book.chapters.map(c => `${c.title}: ${c.text.slice(0, 1000)}`).join("\n");
  const response = await discussReply(book.discussion, context); book.discussion.push({ role: "assistant", content: response, at: new Date().toISOString() }); await saveBook(book);
  return NextResponse.json({ reply: response });
}
