import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Book } from "./types";

const file = path.join(process.cwd(), "data", "books.json");
let serial: Promise<unknown> = Promise.resolve();
async function localBooks(): Promise<Book[]> {
  try { return JSON.parse(await readFile(file, "utf8")) as Book[]; } catch { return []; }
}
async function persist(books: Book[]) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, JSON.stringify(books, null, 2)); }

export async function listBooks(): Promise<Book[]> {
  if (process.env.POSTGRES_URL || process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless"); const sql = neon(process.env.POSTGRES_URL || process.env.DATABASE_URL!);
    await sql`CREATE TABLE IF NOT EXISTS storycast_books (id TEXT PRIMARY KEY, hash TEXT UNIQUE NOT NULL, data JSONB NOT NULL)`;
    const rows = await sql`SELECT data FROM storycast_books ORDER BY (data->>'addedAt') DESC`;
    return rows.map(row => row.data as Book);
  }
  return localBooks();
}
export async function findBook(id: string): Promise<Book | undefined> { return (await listBooks()).find(b => b.id === id); }
export async function findByHash(hash: string): Promise<Book | undefined> { return (await listBooks()).find(b => b.hash === hash); }
export async function saveBook(book: Book): Promise<void> {
  const action = async () => {
    if (process.env.POSTGRES_URL || process.env.DATABASE_URL) {
      const { neon } = await import("@neondatabase/serverless"); const sql = neon(process.env.POSTGRES_URL || process.env.DATABASE_URL!);
      await sql`CREATE TABLE IF NOT EXISTS storycast_books (id TEXT PRIMARY KEY, hash TEXT UNIQUE NOT NULL, data JSONB NOT NULL)`;
      await sql`INSERT INTO storycast_books (id,hash,data) VALUES (${book.id},${book.hash},${JSON.stringify(book)}::jsonb) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data`;
    } else {
      const books = await localBooks(); const at = books.findIndex(b => b.id === book.id);
      if (at >= 0) books[at] = book; else books.unshift(book); await persist(books);
    }
  };
  serial = serial.then(action, action); await serial;
}
