import { createHash } from "node:crypto";
import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { findBook } from "@/lib/store";
import { segmentDialogue } from "@/lib/ingest";
const querySchema = z.object({ turn: z.coerce.number().int().min(0).max(10000).optional(), preview: z.string().optional() });
const voices = new Set(["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer"]);
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ id: string; chapterId: string }> }) {
  if (!process.env.OPENAI_API_KEY) return new Response(null, { status: 204 });
  const { id, chapterId } = await params; const book = await findBook(id); const chapter = book?.chapters.find(c => c.id === chapterId);
  if (!book || !chapter) return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams)); if (!parsed.success) return NextResponse.json({ error: "Invalid turn index" }, { status: 400 });
  const turn = parsed.data.preview ? undefined : parsed.data.turn === undefined ? undefined : segmentDialogue(chapter.text, book.characters)[parsed.data.turn];
  const character = parsed.data.preview ? book.characters.find(c => c.id === parsed.data.preview) : turn && book.characters.find(c => c.name.toLowerCase() === turn.speaker.toLowerCase());
  if ((!turn && !character) || (!parsed.data.preview && !turn)) return NextResponse.json({ error: "Turn not found" }, { status: 404 });
  const text = parsed.data.preview && character ? `Hello. My name is ${character.name}. I’m glad you’re here to hear my story.` : turn!.text;
  const voice = voices.has(character?.voice ?? "") ? character!.voice : "alloy";
  const etag = `"${createHash("sha256").update(`${voice}:${text}`).digest("hex")}"`;
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const audio = await client.audio.speech.create({ model: "gpt-4o-mini-tts", voice: voice as "alloy", input: text.slice(0, 1200), instructions: "Read this as literary audiobook narration at a relaxed, natural pace, around 155 words per minute at 1x. Keep the voice clear and expressive without rushing." });
    return new Response(await audio.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400", ETag: etag } });
  } catch (error) { console.error("Turn synthesis failed", error); return NextResponse.json({ error: "This speech turn could not be generated." }, { status: 502 }); }
}
