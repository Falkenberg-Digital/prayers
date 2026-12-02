---
type: Decision
title: "0007 One ONNX Runtime thread, loaded at runtime"
description: "Fast enough, and the site needs no cross-origin isolation headers."
status: stable
tags: [engine, performance, hosting]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

ONNX Runtime can use several threads, but only on cross-origin isolated pages (special COOP and COEP headers). Inside a worker its threads did not start at all: loading hung. Bundling it with Vite also broke threads, because it starts extra workers from its own script file.

# Decision

ONNX Runtime Web 1.31.1 runs with `numThreads = 1` and is loaded at runtime from `static/vendor/ort/` (copied by `scripts/vendor.mjs`), like eSpeak. The site does not need cross-origin isolation headers.

# Consequences

- Speed is enough: the 21-second Ave Maria is made in about 0.6 s, the first sound after about 0.2 s, and playback starts while the rest is made.
- Simpler hosting: `.htaccess` needs no special headers.
- If a much larger model comes, revisit threads (for example ONNX Runtime's proxy mode in the page).

# Alternatives considered

- Several threads in the page with isolation headers (the first plain JavaScript version): worked, but blocked the page and needed the headers.

# Record

Made by Claude Code during the migration on 2026-12-02, from what testing showed; not yet reviewed by the project owner.
