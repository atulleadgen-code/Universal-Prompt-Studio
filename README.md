# Universal Prompt Studio

Turn rough ideas into complete, production-grade AI prompts in four phases
(Phase 1 → Phase 4). Ambiguous spots automatically become `____` placeholders
so you never ship a vague prompt.

Built with a 100% free stack: **Next.js (App Router) + Tailwind CSS** on the
**Vercel Hobby plan**, **Lucide** icons, and your own **Google Gemini Free API
key** — stored only in your browser's localStorage.

## The Three Modes

| Mode | Tab | How it works | Cost |
|------|-----|--------------|------|
| **Quick Form** | `[Quick Form]` | Fill a single form → master prompt generated in <1s by pure client-side JS | Free & unlimited, zero API calls |
| **AI Co-Pilot** | `[AI Assistant]` | Chat with a Gemini 1.5 Flash bot that interviews you and assembles the prompt in the background | Free tier (~15 req/min), key stored in localStorage |
| **Workflow Canvas** | `[Custom Canvas]` | Drag-and-drop prompt blocks (System Role, Architecture, Parallel Agents, Execution Steps…) and compile a custom line-up | Free & unlimited, built on React Flow |

Plus a **Library** tab for saved prompts with **Export to JSON** backup.

## Free API Setup

1. Open **Settings** in the app header.
2. Get a free Gemini API key at <https://aistudio.google.com/apikey> (Free tier:
   ~15 requests/minute).
3. Paste the key and save. It is stored in `localStorage` and never leaves your
   browser — no billing on your side.

> The Co-Pilot auto-applies a short request delay (debounce) and shows friendly
> messages on `429 Rate Limit` so the free tier stays happy.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production Build

```bash
npm run build
npm run start
```

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create an optimized production build
- `npm run start` — serve the production build
- `npm run lint` — run ESLint

## One-Click Deploy (Free)

Zero-config files are included: `vercel.json` and `netlify.toml`.

### Vercel (recommended)

The quickest way — click **Deploy** on the Vercel dashboard and import this repo
(no config needed, `vercel.json` is already present):

```bash
# 1. Install the Vercel CLI (free)
npm i -g vercel

# 2. Deploy to production from the project root
vercel --prod

# 3. The output prints a public URL, e.g.
# https://universal-prompt-studio.vercel.app
```

CLI alternative (one command, always the latest build):

```bash
npx vercel --prod
```

### Netlify

```bash
# 1. Install the Netlify CLI (free)
npm i -g netlify-cli

# 2. Build the site
npm run build

# 3. Deploy the .next output (netlify.toml handles routing)
netlify deploy --prod --dir=.next
```

Or drag-and-drop: push the repo to GitHub, then in the Netlify dashboard choose
"Import from Git" → pick the repo → deploy. Netlify auto-detects Next.js.

> Every deploy is served over HTTPS and generates a live, shareable URL that
> anyone can open.

## Privacy & Data

- API key, drafts, saved prompts and chat history live in browser `localStorage`.
- Use **Export JSON** in the Library or on any prompt output to back up your work
  before clearing browser history/cache.
