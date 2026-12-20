import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { findBook } from "@/lib/store";
import Reader from "@/components/Reader";
export const dynamic = "force-dynamic";
export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const book = await findBook(id); if (!book) notFound();
  return <main className="reader-shell"><header className="reader-top"><Link className="brand" href="/"><span className="brand-mark"><ChevronLeft size={18}/></span> library</Link><Link href="/" className="reader-logo">storycast</Link><div className="reader-tools"><Link href={`/books/${id}/discuss`}>Discuss</Link><Link href={`/books/${id}/quiz`}>Quiz studio</Link></div></header><Reader initialBook={book}/></main>;
}
