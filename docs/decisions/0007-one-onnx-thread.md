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

ONNX Runtime can use several threads, but only on cross-origin isolated pages (special COOP and COEP headers). Inside the engine worker, with those headers in place, loading hung as soon as more than one thread was asked for. The cause was not investigated. Bundling ONNX Runtime with Vite also broke threads, because it starts extra workers from its own script file (`ort.wasm.bundle.min.mjs`), which the bundle no longer contains.

# Decision

ONNX Runtime Web runs with `numThreads = 1` and is loaded at runtime from `static/vendor/ort/<version>/` (copied by `scripts/vendor.mjs`), like eSpeak. The site does not need cross-origin isolation headers.

# Consequences

- Speed, measured on a desktop Mac only: the 21-second Ave Maria is made in about 0.6 s, the first sound comes after about 0.2 s, and playback starts while the rest is made. **Phones are not measured yet.** A mid-range phone may be several times slower, which would still be faster than real time, but the wait before the first sound grows. Measure there before relying on this.
- Simpler hosting: `.htaccess` needs no special headers.
- The runtime and model files are not bundled, so their names carry no content hash. They are served from folders named by version (`scripts/runtime-files.mjs`), which `.htaccess` caches for a year. A new version gets a new folder, so returning visitors never mix an old cached model with new code.
- Revisit threads if phones turn out too slow or a much larger model comes.

# Alternatives considered

- Several threads in the page with isolation headers (the first plain JavaScript version): worked, but blocked the page while speech was made, and needed the headers.
- Several threads in the worker: hung (see Context), cause unknown.
- ONNX Runtime's proxy mode (the page starts the runtime in its own worker) and its WebGPU backend: not tried. They are the first things to try if one thread is too slow.

# Record

Made by Claude Code during the migration on 2026-12-02, from what testing showed. Reviewed by Claude Code on 2026-12-02 (unknown hang cause, phones not measured, caching of the unhashed files) and accepted by the project owner with these revisions.
