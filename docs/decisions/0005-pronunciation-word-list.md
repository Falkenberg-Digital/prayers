---
type: Decision
title: "0005 Pronunciation word list with a stand-in word"
description: "Old church words get fixed phonemes without changing the stress of their neighbours."
status: stable
tags: [pronunciation, content]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

eSpeak mispronounces old church words and names ("gebenedeit", "Pilatus", "Kyrie"). Phonemizing such a word on its own and splicing it into the sentence changed the stress of neighbouring words.

# Decision

Words in `content/lexicon.txt` ([format](../specs/word-list.md)) are replaced by the stand-in word "Zebrafink", whose phonemes eSpeak gives the same in any context. The sentence is phonemized as a whole, then the listed phonemes are swapped in for the stand-in. If the stand-in does not come back cleanly, the sentence is phonemized without the word list.

# Consequences

- Fixes are data, not code: add a line to the word list.
- The command line tool (`tools/speak_fixed.py`) uses the same approach and the same file.

# Alternatives considered

- Fine-tuning the model on prayers: needs a GPU and recordings; may still be useful for speaking style, not for single words.

# Record

Decided by the project owner on 2026-12-02; written down by Claude Code.
