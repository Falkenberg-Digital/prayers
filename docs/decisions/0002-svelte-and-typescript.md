---
type: Decision
title: "0002 Svelte 5 and TypeScript"
description: "SvelteKit with Svelte 5 runes and strict TypeScript, chosen over React."
status: stable
tags: [frontend, svelte, typescript]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

The first version was one JavaScript file per concern and hand-written DOM code (web/), which would be hard to maintain. The owner asked for TypeScript and Svelte or React.

# Decision

Svelte 5 (runes mode everywhere) with SvelteKit 3 and strict TypeScript. Shared state lives in classes with `$state` fields in `src/lib/state/*.svelte.ts`, handed to components with `createContext`. Effects are used only to sync with things outside Svelte (saving settings).

# Consequences

- Less code for state that changes over time (playback, highlighting) and a smaller download, which matters next to a 38 MB voice.
- SvelteKit 3 specifics apply: `#lib/...` imports with file extensions, configuration in `vite.config.ts`, `asset()` and `resolve()` from `$app/paths`.

# Alternatives considered

- React: larger ecosystem and more developers know it; preferable if a future team works in React. Not chosen because the owner chose Svelte.

# Record

Decided by the project owner on 2026-12-02; written down by Claude Code.
