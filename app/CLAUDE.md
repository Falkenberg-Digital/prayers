# Gebete hören — prayer reader app

German Catholic prayers read aloud by the tiny-voca-de voice, entirely in the browser, with the spoken word
underlined. Direction: a learning app for non-native speakers ([../docs/product-direction.md](../docs/product-direction.md)).

## Read first

The knowledge bundle in [../docs/](../docs/index.md) (Open Knowledge Format v0.3) holds the why and the formats:

- [../docs/architecture.md](../docs/architecture.md): layers, what may import what, how a reading flows.
- [../docs/decisions/](../docs/decisions/index.md): one record per decision. Check them before changing an approach;
  record new decisions there.
- [../docs/specs/](../docs/specs/index.md): prayer markup, word list, word timings, engine worker protocol.

## Commands

```bash
npm run dev          # dev server (copies runtime files into static/ first)
npm run build        # static site in build/ (upload all of it, including .htaccess)
npm run preview      # serve build/ (restart it after each build: it keeps the old pages)
npm run check        # TypeScript and Svelte types
npm run lint         # Prettier and ESLint
npm test             # Vitest, including the phoneme parity test against Python
npm run docs:check   # OKF rules and links of ../docs/
```

Regenerate the parity fixtures after changing a prayer or the word list (from `prayers/`, the repository
root):

```bash
../tiny-voca-de/.venv/bin/python tools/python-reference.py
```

## Rules

- **Hosting is a PHP and MariaDB webspace, and GitHub Pages under `/prayers/`.** No Node.js on the server;
  every page is prerendered ([0001](../docs/decisions/0001-static-site-on-php-webspace.md),
  [0013](../docs/decisions/0013-github-pages.md)). Every link goes through `resolve()` or `asset()`, never a
  hard-coded `/...`. Server features go through a PHP API behind
  `src/lib/storage/store.ts` ([0006](../docs/decisions/0006-storage-interface.md)).
- **`src/lib/engine/` stays free of Svelte and DOM code.** It runs in a Web Worker and in Node tests
  ([0003](../docs/decisions/0003-engine-in-a-web-worker.md)).
- **Phonemes must match Python exactly.** Keep `espeak-ng` at 1.0.2 and keep `npm test` green
  ([0004](../docs/decisions/0004-phoneme-parity-with-python.md)).
- **Content lives in `src/lib/content/`** (prayers, word list); `../tools/speak_fixed.py` reads the same files
  ([0011](../docs/decisions/0011-content-lives-in-the-app.md)).
- **Svelte 5 runes only**: shared state in classes in `src/lib/state/*.svelte.ts`, passed by `createContext`;
  `$derived` over `$effect`; effects only to sync with things outside Svelte.
- **SvelteKit 3**: import with `#lib/...` plus the file extension (`.ts`), configuration lives in
  `vite.config.ts`, paths through `asset()` and `resolve()` from `$app/paths`.
- **Audio pieces are transferred** from the worker: never read a piece after posting it.
- Formatting is Prettier with tabs; run `npm run lint` and `npm run check` before calling work done.
- **The model comes from the tiny-voca-de clone next to this repository**, checked against
  `../upstream.json`; never edit the clone ([0012](../docs/decisions/0012-own-repository-next-to-tiny-voca-de.md)).
- The model writes an AI-generated watermark into the audio and the WAV metadata says so; keep both.
- eSpeak NG is GPL-3.0: publishing the site distributes it.

## Layout

```text
src/lib/engine/      text front end (text/), eSpeak, ONNX model, reader, timing, dsp, worker + client
src/lib/audio/       StreamPlayer (gapless playback, current position)
src/lib/content/     prayers/*.txt, lexicon.txt, PRAYERS
src/lib/storage/     Store interface (LocalStore now, PHP API later)
src/lib/state/       Settings, Engine, Playback, AppState (context)
src/lib/components/  UI pieces
src/routes/          /, /gebet/[id]/, /player/
scripts/             vendor.mjs and runtime-files.mjs (versioned runtime and model files), okf-check.mjs
static/.htaccess     Apache file types and caching
```
