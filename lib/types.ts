export type Character = { id: string; name: string; role: string; description: string; voice: string; rate: number; pitch: number };
export type Chapter = { id: string; title: string; text: string; words: number };
export type Book = { id: string; hash: string; title: string; author?: string; addedAt: string; chapters: Chapter[]; characters: Character[]; progress: number; currentChapter: number; questions: Array<{ question: string; answer: string; at: string }>; discussion: Array<{ role: "user" | "assistant"; content: string; at: string }>; quizzes: Array<{ at: string; score: number; total: number; title: string }> };
export type Turn = { speaker: string; text: string; emotion: string };
