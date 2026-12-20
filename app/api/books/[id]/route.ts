import { NextResponse } from "next/server";
import { findBook } from "@/lib/store";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id);
  return book ? NextResponse.json(book) : NextResponse.json({ error: "Book not found" }, { status: 404 });
}
