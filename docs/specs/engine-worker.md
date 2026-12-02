---
type: Specification
title: "Engine worker protocol"
description: "The messages between the page and the engine worker."
status: stable
tags: [protocol, engine]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# Messages

Defined in `src/lib/engine/protocol.ts`; the page uses them only through `EngineClient` (`client.ts`).

| To the worker                   | Meaning                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| `load { files, lexicon }`       | Load the model, eSpeak and ONNX Runtime from the given absolute URLs; use this word list. |
| `read { id, markup, settings }` | Read a text. A new `read` stops the one before.                                           |
| `stop { id }`                   | Stop reading `id` before its next phrase.                                                 |
| `lexicon { id, text }`          | Replace the word list.                                                                    |

| From the worker                                                   | Meaning                                                                                           |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `progress { loaded, total }`                                      | Bytes loaded (total is 0 when the server sends no length).                                        |
| `ready { voices, rate, lexiconSize }` / `load-failed { message }` | Loading finished or failed.                                                                       |
| `piece { id, piece }`                                             | The next piece of the recording: `audio` (transferred), `at` (seconds), `words`, `done`, `total`. |
| `done { id, result }`                                             | All pieces sent; `result` has `samples`, `words` and `phonemes`.                                  |
| `stopped { id }` / `failed { id, message }`                       | Reading ended early.                                                                              |
| `lexicon-set { id, size }` / `lexicon-failed { id, message }`     | Word list replaced, or the line that is wrong.                                                    |

# Rules

- Pieces arrive in order and without gaps: piece `n+1` starts where piece `n` ends.
- A piece's audio buffer is transferred: the worker must not read it after sending.
- Settings are plain values (`VoiceSettings` in `reader.ts`).
