import { describe, expect, it } from "vitest";
import { fallbackCharacters, pdfHash, segmentDialogue, splitChapters } from "./ingest";

describe("PDF hash deduplication", () => {
  it("returns the same SHA-256 for identical bytes and a different hash for changed bytes", () => {
    const a = new TextEncoder().encode("sample pdf bytes");
    expect(pdfHash(a)).toBe(pdfHash(new TextEncoder().encode("sample pdf bytes")));
    expect(pdfHash(a)).not.toBe(pdfHash(new TextEncoder().encode("other bytes")));
  });
});

describe("chapter splitting", () => {
  it("splits explicit chapter headings in order", () => {
    const text = `Chapter One\n${"A quiet beginning. ".repeat(10)}\nChapter Two\n${"The story continues. ".repeat(10)}`;
    const result = splitChapters(text);
    expect(result).toHaveLength(2); expect(result[0].title).toBe("Chapter One"); expect(result[1].text).toContain("continues");
  });
  it("uses a fallback chunker without headings", () => {
    const text = Array.from({length:12}, (_,i)=>`Paragraph ${i}. ${"The story moves forward. ".repeat(50)}`).join("\n\n");
    expect(splitChapters(text).length).toBeGreaterThan(1);
  });
});

describe("dialogue segmentation", () => {
  it("labels recognized speaker lines and leaves other text as narration", () => {
    const cast = fallbackCharacters("Mara met Jon. Mara returned. Jon waited. Mara asked. Jon answered. Mara smiled.");
    const mara = cast.find(c=>c.name==="Mara"); expect(mara).toBeTruthy();
    const turns = segmentDialogue("Mara: We should go.\nThe rain had stopped.", [mara!]);
    expect(turns[0]).toMatchObject({speaker:"Mara",text:"We should go."});
    expect(turns[1].speaker).toBe("Narrator");
    expect(segmentDialogue('“We should go,” said Mara.', [mara!])[0]).toMatchObject({speaker:"Mara",text:"We should go,"});
  });
});
