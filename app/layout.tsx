import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "StoryCast — Step inside the story", description: "Turn your books into interactive, multi-voice listening experiences." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
