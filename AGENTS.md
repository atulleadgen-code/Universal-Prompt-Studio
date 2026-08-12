<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Universal Prompt Studio

Next.js 16.3.0 (App Router, Turbopack dev) + React 19 + Tailwind v4. Pure client-side app: every page/component is a `"use client"` component; all state lives in `localStorage` (keys prefixed `ups.`). Never add server routes, env vars, or a backend — the 100%-free, no-billing model depends on it.

## Commands

- `npm run dev` — dev server (use `--hostname 0.0.0.0` when preview must be reachable remotely)
- `npm run build` — production build (also runs TypeScript)
- `npm run start` — serve production build
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)

No test framework is installed. To sanity-check the pure-JS prompt engine, run ad-hoc scripts with `npx tsx <file>`; gate merges on `npm run build` + `npm run lint` both passing. Note: `npm run build` is the typecheck gate — there is no separate `typecheck` script.

## Non-obvious architecture

- `src/lib/hooks.ts` is the ONLY sanctioned way to read/write localStorage in render. It uses `useSyncExternalStore` (`useStorageValue` / `writeStorage` / `removeStorage`) so it is hydration-safe and React-19-lint-clean. Do NOT replace it with `useState`+`useEffect` or raw `window.localStorage` reads — that reintroduces hydration mismatches and lint errors.
- `src/lib/storage.ts` maps `STORAGE_KEYS` (apiKey, model, drafts, savedPrompts, chatHistory, canvas) and exposes typed reactive hooks (`useSavedPrompts`, `useAPIKey`, …). Gemini API key lives ONLY in localStorage; never send it to any server.
- `src/lib/promptEngine.ts` (`generatePrompt`, `phaseToText`, `parseAgentCount`) generates the 4-phase master prompt synchronously — the Quick Form preview updates on every keystroke via `useMemo`. Blank fields become `____` placeholders.
- `src/lib/gemini.ts` calls the Gemini REST API directly from the browser (`https://generativelanguage.googleapis.com/...`). 429 → `RateLimitError`/`rateLimited`; the Co-Pilot falls back to an offline wizard.
- `src/app/page.tsx` hosts 4 tabs (quick/chat/canvas/library) + Settings. `resetTick` key forces a remount after Settings → Reset data.

## Repo-specific gotchas

- Hydration is strict here. Two patterns are required to stay correct:
  - Canvas blocks must be seeded in a `useEffect` (empty initial `useNodesState<Node>([])`) so SSR and first client paint match.
  - Dialogs reset internal state via a parent-side `key={open ? "open" : "closed"}` remount, never via effects.
- React Flow v12 (`@xyflow/react`): always type with the generic — `useNodesState<Node>([])` — otherwise TS infers `never[]`. Node data goes through a `toBlockData` unknown-cast helper.
- `lucide-react` icon names: not every lucide icon exists (e.g. `NetworkOff` is `WifiOff`). Verify before importing.
- Stale-browser hydration errors: the dev overlay can REPLAY old hydration errors from a tab that was open before code changed (`ReplaySsrOnlyErrors` in the stack). Verify served HTML/chunks are fresh before debugging code — run `curl -s localhost:3000/` and grep the current text.
- `next.config.ts` uses `allowedDevOrigins` (NOT the older `allowedHosts`) for the `*.monkeycode-ai.live` preview domain. Keep the `**` subdomain wildcard entry.
- Tailwind v4 is configured via `@import "tailwindcss"` in `src/app/globals.css` (PostCSS plugin, no `tailwind.config`). Use `cn()` from `src/lib/cn.ts` for conditional classes.
- Path alias `@/*` → `./src/*`. `LayoutProps<"/">` (used in `layout.tsx`) is a Next 16 type.
- `src/components/ui/` holds shadcn-style primitives (button, card, dialog, toast…); feature components live in `src/components/` and own their sections.

## Deploy

Zero-config files exist: `vercel.json` (framework nextjs, output `.next`) and `netlify.toml` (build `npm run build`, publish `.next`). Deploy via `npx vercel --prod` or `netlify deploy --prod --dir=.next`. README documents the full flow.
