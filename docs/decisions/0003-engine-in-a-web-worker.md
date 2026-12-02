---
type: Decision
title: "0003 Engine in a Web Worker, free of UI code"
description: "Text front end, eSpeak and the model run in one worker behind a typed protocol."
status: stable
tags: [engine, architecture]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

Making speech takes CPU time (eSpeak, text preparation, the model). In the page itself it would make scrolling and buttons stutter. The engine should also be testable in Node.

# Decision

Everything under `src/lib/engine/` is plain TypeScript with no Svelte or DOM code. It runs in one module worker (`worker.ts`); the page talks to it only through `EngineClient` and the typed messages of the [engine worker protocol](../specs/engine-worker.md). The model is reached through a `Synthesizer` interface, so the reader can be tested with a fake model.

# Consequences

- The page stays responsive while speech is made.
- Pieces of audio are transferred to the page, not copied; code must not use a piece after handing it over (a bug of this kind was found and is covered by `reader.spec.ts`).
- Large files load once per visit in the worker.

# Alternatives considered

- Engine in the page: simpler, but blocks the interface.
- ONNX Runtime's own `proxy` worker: would move only the model, not eSpeak and text preparation.

# Record

Proposed by Claude Code in the architecture the project owner approved on 2026-12-02; written down by Claude Code.
