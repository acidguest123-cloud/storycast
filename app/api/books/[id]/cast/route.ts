import { NextResponse } from "next/server";
import { z } from "zod";
import { findBook, saveBook } from "@/lib/store";
const schema = z.object({ characterId: z.string().min(1), voice: z.enum(["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer"]) });
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ error: "Invalid voice assignment" }, { status: 400 });
  const character = book.characters.find(c => c.id === parsed.data.characterId); if (!character) return NextResponse.json({ error: "Character not found" }, { status: 404 });
  character.voice = parsed.data.voice; await saveBook(book); return NextResponse.json({ character });
}
