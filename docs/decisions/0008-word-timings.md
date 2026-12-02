---
type: Decision
title: "0008 Word timings from the model's durations"
description: "Highlighting and the JSON and WebVTT exports use the model's own sound lengths."
status: stable
tags: [timing, highlighting, export]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

The owner wants the word being spoken highlighted during playback, and the timing exported so it can be re-applied elsewhere.

# Decision

The model already returns how many frames each token lasts; summed per word they give each word's start and end with no extra analysis. Written words are matched to spoken words one to one when the counts agree, otherwise spread evenly over the phrase. Exports: a JSON file and WebVTT subtitles ([format](../specs/word-timings.md)); the player page re-applies a WAV with its JSON.

# Consequences

- Highlighting is exact to the frame (about 11 ms) for all prayers; only numbers and abbreviations use the even spread.
- The command line tool writes the same files (`--timings x.json` or `x.vtt`).

# Alternatives considered

- Forced alignment of the finished audio: more work and less exact than the model's own durations.

# Record

Decided by the project owner on 2026-12-02; written down by Claude Code.
