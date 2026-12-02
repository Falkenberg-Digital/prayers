---
type: Architecture
title: "Architecture of the prayer reader"
description: "The layers of the app, what each may depend on, and how a reading flows through them."
status: stable
tags: [architecture, svelte, typescript]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# Layers

| Folder (`src/lib/`) | Holds                                                                                                           | May import                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `engine/`           | Text front end (`text/`), eSpeak, the ONNX model, the reader, timings, audio helpers, the worker and its client | nothing outside `engine/`                                                    |
| `audio/`            | `StreamPlayer`: plays pieces as they arrive and reports the moment being heard                                  | browser APIs only                                                            |
| `content/`          | Prayer texts (`prayers/*.txt`), the word list (`lexicon.txt`), `PRAYERS`                                        | nothing                                                                      |
| `storage/`          | `Store` interface, `LocalStore`, `MemoryStore`                                                                  | nothing                                                                      |
| `state/`            | Svelte 5 rune classes: `Settings`, `Engine`, `Playback`, `AppState` (shared by context)                         | `engine/`, `audio/`, `content/`, `storage/`                                  |
| `components/`       | Display and input only                                                                                          | `state/`, `content/`, pure helpers from `engine/` (`markup.ts`, `timing.ts`) |
| `src/routes/`       | Pages: `/`, `/gebet/[id]/`, `/player/`                                                                          | everything above                                                             |

`engine/` has no Svelte and no DOM code, so it runs in a worker, in Node (tests) and could run in a future server or native app. See [decision 0003](/decisions/0003-engine-in-a-web-worker.md).

# A reading, step by step

1. `PrayerReader.svelte` calls `playback.play(text, settings)` from the click (browsers start audio only after one).
2. `Playback` creates a `StreamPlayer` and asks the `EngineClient` to read; the client posts `read` to the worker ([protocol](/specs/engine-worker.md)).
3. In the worker, `Reader` splits the [markup](/specs/prayer-markup.md) into phrases, phonemizes every sentence in one eSpeak run (with the [word list](/specs/word-list.md)), then calls the model phrase by phrase.
4. Each phrase and each pause goes back as a `piece` (its audio is transferred, not copied) with its [word times](/specs/word-timings.md).
5. `StreamPlayer` schedules the piece right after the previous one; `Playback` follows the audio clock every frame and sets `current`, the word to underline.
6. On `done`, `Playback` joins the pieces into the recording for the WAV, JSON and VTT downloads.

# Build and hosting

`npm run build` writes static files to `build/` ([decision 0001](/decisions/0001-static-site-on-php-webspace.md)). `scripts/vendor.mjs` copies the runtime files into versioned folders of `static/` first ([decision 0007](/decisions/0007-one-onnx-thread.md)): eSpeak NG, ONNX Runtime Web and the model files from the tiny-voca-de clone, checked against `upstream.json` ([decision 0012](/decisions/0012-own-repository-next-to-tiny-voca-de.md)). `static/.htaccess` sets file types and caches hashed and versioned files for a year.

# Checks

`npm run check` (types), `npm run lint` (Prettier and ESLint), `npm test` (Vitest, including the [parity test](/decisions/0004-phoneme-parity-with-python.md)).
