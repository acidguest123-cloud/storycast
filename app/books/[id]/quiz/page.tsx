import { notFound } from "next/navigation";
import { findBook } from "@/lib/store";
import { QuizStudio } from "@/components/BookTools";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;const book=await findBook(id);if(!book)notFound();return <QuizStudio book={book}/>}
