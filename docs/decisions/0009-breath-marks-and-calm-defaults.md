---
type: Decision
title: "0009 Breath marks, calm defaults and breath removal"
description: "How prayers are paced so they sound calm and natural."
status: stable
tags: [audio, content, pacing]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

Read straight through, the female voice sounded hectic. Pauses at every comma sounded strange (for example before "Maria"). After a phrase the model sometimes adds an audible exhale (heard as a sigh after "Amen").

# Decision

Pauses come only from `|` breath marks and sentence ends ([markup](../specs/prayer-markup.md)); a phrase ending at a breath mark gets a comma so the melody stays open. Defaults: speed 0.8, pitch range 0.7, 0.3 s per breath, 0.5 s per sentence. A line can set its own pause, speed and range (used for a slow, calm "Amen"). The exhale after each phrase is faded out by a loudness and noisiness rule; the length stays the same.

# Consequences

- Prayer texts carry their own pacing.
- Training the voice for a calmer style remains possible later (needs a CUDA GPU).

# Alternatives considered

- Pauses at every comma: rejected by the owner after listening.
- Fine-tuning the model: postponed.

# Record

Decided by the project owner on 2026-12-02; written down by Claude Code.
