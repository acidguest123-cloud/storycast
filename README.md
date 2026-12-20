# StoryCast

StoryCast turns a text-based book PDF into a chaptered listening experience with a cast panel, pause-to-ask story companion, literary discussion lounge, and quiz studio.

## Local setup

1. Install Node.js 20.9 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and add `OPENAI_API_KEY` for book-grounded Q&A, cast profiling, and quiz generation. The app still opens without it, using local cast heuristics and browser speech synthesis.
4. Run `npm run dev` and visit `http://localhost:3000`.

Without a database URL, book records are stored in `data/books.json` for local development. Set `POSTGRES_URL` or `DATABASE_URL` to a Neon connection string for Vercel serverless persistence. Do not commit `.env.local` or user PDFs.

## Deployment to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Set `OPENAI_API_KEY` in Vercel project environment variables. Add `POSTGRES_URL` (Neon) for durable multi-instance persistence.
3. Deploy. PDF ingestion is limited to 40 MB and parses text, splits chapters, and profiles a small cast during the upload request. Speech is spoken in short browser batches; speech rates can be changed per listener.

The app uses Node.js route handlers for PDF parsing and AI calls. API keys stay server-side. The multipart upload route accepts PDFs up to 4 MB to fit Vercel request limits. Audio is generated one short turn per request and cached by the browser; when `OPENAI_API_KEY` is absent, Web Speech voices provide a local fallback. AI analysis and generated quizzes need the key. Scanned PDFs without selectable text need OCR before upload.

## Playback pace

The reader offers 0.5×, 0.75×, 1×, 1.25×, 1.5×, 1.75×, and 2×. The 1× reference is about 155 words per minute, near the commonly cited 150–160 wpm comfortable listening and audiobook range. Actual browser voices vary, and listeners can choose any rate that feels right. See [speech rate and listening comprehension research](https://portalrecerca.uab.cat/en/publications/the-effect-of-speech-rate-on-easy-language-audios-comprehension/) and [Brysbaert’s reading-rate meta-analysis reference](https://doi.org/10.1016/j.jml.2019.104047).

## Commands

- `npm run dev` — local development
- `npm run lint` — lint source
- `npm test` — unit tests
- `npm run build` — production build
