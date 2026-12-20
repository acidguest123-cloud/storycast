import OpenAI from "openai";
import { z } from "zod";
import type { Character } from "./types";
const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey ? new OpenAI({ apiKey }) : null;
const castSchema = z.array(z.object({ name: z.string(), role: z.string(), description: z.string(), voice: z.string().default("alloy") })).max(8);
export async function profileCharacters(text: string): Promise<Character[]> {
  if (!client) return [];
  try {
    const result = await client.chat.completions.create({ model: "gpt-4o-mini", response_format: { type: "json_object" }, messages: [
      { role: "system", content: "Identify the narrator and up to five central characters from the provided book excerpt. Return JSON {\"characters\":[{\"name\":string,\"role\":string,\"description\":string,\"voice\":string}]}. Descriptions must cite only explicit textual evidence; don't infer protected traits, ethnicity, or age. Use voice names from alloy, echo, fable, onyx, nova, shimmer. Do not create biographical certainty from stereotypes. The narrator is required." },
      { role: "user", content: text.slice(0, 12000) }
    ] });
    const raw = JSON.parse(result.choices[0]?.message.content ?? "{}");
    const parsed = castSchema.safeParse(raw.characters);
    if (!parsed.success) return [];
    return parsed.data.map((c, i) => ({ ...c, id: `cast-${i}`, rate: 1, pitch: 1 }));
  } catch { return []; }
}
export async function answer(prompt: string, context: string, spoiler: boolean) {
  if (!client) return spoiler ? "StoryCast’s AI companion isn’t configured yet. Add OPENAI_API_KEY to enable book-grounded answers." : "StoryCast’s AI companion isn’t configured yet. Add OPENAI_API_KEY to enable spoiler-aware answers.";
  const result = await client.chat.completions.create({ model: "gpt-4o-mini", messages: [
    { role: "system", content: `You are a thoughtful literary companion. Answer from the provided text${spoiler ? " and any broader story context supplied" : " only"}. Cite short quotes or explain when evidence is limited. Do not reveal later events unless spoiler mode is enabled.` },
    { role: "user", content: `Available story context:\n${context.slice(0, 15000)}\n\nQuestion: ${prompt}` }
  ] });
  return result.choices[0]?.message.content ?? "I couldn't form an answer from the available passage.";
}
export async function discussReply(messages: Array<{ role: "user" | "assistant"; content: string }>, context: string) {
  if (!client) return "Add OPENAI_API_KEY to enable the discussion lounge. Your message is saved locally.";
  const result = await client.chat.completions.create({ model: "gpt-4o-mini", messages: [
    { role: "system", content: `Discuss symbolism, themes, rhetoric, and narrative craft with curiosity. Ground claims in this book context and ask useful follow-up questions. Context:\n${context.slice(0, 10000)}` }, ...messages.slice(-8)
  ] }); return result.choices[0]?.message.content ?? "What detail in the text would you like to explore?";
}
export async function makeQuiz(context: string, count: number, focus: string, difficulty: string) {
  if (!client) return [{ question: "Which detail from the selected text stood out most to you?", options: [], answer: "Open-ended reflection", explanation: "Quiz generation needs OPENAI_API_KEY." }];
  const result = await client.chat.completions.create({ model: "gpt-4o-mini", response_format: { type: "json_object" }, messages: [
    { role: "system", content: `Create ${count} multiple-choice ${difficulty} questions focused on ${focus}, using only the supplied chapter excerpts. Return JSON {"items":[{"question":string,"options":[string,string,string,string],"answer":string,"explanation":string}]}. answer must equal one option. Each explanation must name the relevant chapter and include a very short supporting phrase from the excerpt.` },
    { role: "user", content: context.slice(0, 12000) }
  ] }); return z.array(z.object({ question: z.string(), options: z.array(z.string()).length(4), answer: z.string(), explanation: z.string() })).max(10).parse(JSON.parse(result.choices[0]?.message.content ?? "{}").items);
}
