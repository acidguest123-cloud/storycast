import { createHash } from "node:crypto";
import type { Chapter, Character, Turn } from "./types";

export const pdfHash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

export function splitChapters(text: string): Chapter[] {
  const clean = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").trim();
  const lines = clean.split("\n");
  const heading = /^\s*(chapter\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b.*|prologue\b.*|epilogue\b.*|part\s+(?:\d+|[ivxlcdm]+)\b.*)\s*$/i;
  const starts: Array<{ index: number; title: string }> = [];
  lines.forEach((line, index) => { if (heading.test(line.trim()) && line.trim().length < 100) starts.push({ index, title: line.trim() }); });
  let groups: Array<{ title: string; text: string }> = [];
  if (starts.length >= 2) {
    groups = starts.map((start, i) => ({ title: start.title, text: lines.slice(start.index + 1, starts[i + 1]?.index ?? lines.length).join("\n").trim() })).filter(x => x.text.length > 80);
  }
  if (!groups.length) {
    const paragraphs = clean.split(/\n\s*\n/).filter(Boolean);
    const target = Math.max(1, Math.ceil(paragraphs.length / Math.max(1, Math.ceil(clean.length / 10000))));
    for (let i = 0; i < paragraphs.length; i += target) groups.push({ title: `Section ${groups.length + 1}`, text: paragraphs.slice(i, i + target).join("\n\n") });
  }
  return groups.map((x, i) => ({ id: `chapter-${i + 1}`, title: x.title, text: x.text, words: x.text.split(/\s+/).filter(Boolean).length }));
}

export function segmentDialogue(text: string, characters: Character[]): Turn[] {
  const names = characters.map(c => c.name).filter(Boolean);
  const paragraphs = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const turns: Turn[] = [];
  const pushChunks = (speaker: string, sentence: string, emotion: string) => {
    const words = sentence.trim().split(/\s+/); let chunk = "";
    for (const word of words) { if (chunk && `${chunk} ${word}`.length > 650) { turns.push({ speaker, text: chunk, emotion }); chunk = word; } else chunk += `${chunk ? " " : ""}${word}`; }
    if (chunk) turns.push({ speaker, text: chunk, emotion });
  };
  for (const line of paragraphs) {
    const match = line.match(/^([A-Z][\p{L}'’-]{1,30})(?:\s*\([^)]*\))?\s*:\s*(.+)$/u);
    if (match && names.some(n => n.toLowerCase() === match[1].toLowerCase())) pushChunks(match[1], match[2], "conversational");
    else {
      const suffixAttribution = line.match(/[“"]([^”"]{1,800})[”"]\s*,?\s*(?:said|asked|replied|whispered|shouted|murmured)\s+([A-Z][\p{L}'’-]{1,30})/u);
      const prefixAttribution = line.match(/\b([A-Z][\p{L}'’-]{1,30})\s+(?:said|asked|replied|whispered|shouted|murmured)\s*[,;:]?\s*[“"]([^”"]{1,800})[”"]/u);
      const attributed = suffixAttribution ? { name: suffixAttribution[2], quote: suffixAttribution[1] } : prefixAttribution ? { name: prefixAttribution[1], quote: prefixAttribution[2] } : undefined;
      const character = attributed && names.find(n => n.toLowerCase() === attributed.name.toLowerCase());
      if (attributed && character) { pushChunks(character, attributed.quote, "conversational"); continue; }
      const sentences = line.match(/[^.!?]+[.!?]+(?:[\"'”’)]*)|[^.!?]+$/g) ?? [line];
      for (const sentence of sentences) pushChunks("Narrator", sentence, "narrative");
    }
  }
  return turns;
}

export function fallbackCharacters(text: string): Character[] {
  const counts = new Map<string, number>();
  for (const match of text.matchAll(/\b([A-Z][a-z]{2,})\b/g)) counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
  const names = [...counts].filter(([n, c]) => c > 3 && !/^(The|This|That|Chapter|When|Then|There|What|They|After|Before|But|And|For|With|From|She|His|Her)$/i.test(n)).sort((a,b) => b[1]-a[1]).slice(0, 5).map(([n]) => n);
  return [{ id: "narrator", name: "Narrator", role: "Narrator", description: "A clear, expressive reading voice.", voice: "alloy", rate: 1, pitch: 1 }, ...names.map((name, i) => ({ id: `character-${i}`, name, role: "Character", description: "Profile inferred from the story text.", voice: ["nova", "echo", "shimmer", "onyx", "fable"][i % 5], rate: 1, pitch: 1 }))];
}
