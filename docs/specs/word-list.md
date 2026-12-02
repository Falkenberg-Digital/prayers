---
type: Specification
title: "Pronunciation word list"
description: "The format of content/lexicon.txt."
status: stable
tags: [format, pronunciation]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# Format

One entry per line: the word, then its phonemes separated by spaces. `ˈ` after a vowel marks the main stress, `ˌ` secondary stress. `#` starts a comment. Matching ignores upper and lower case and takes whole words only. Implemented in `src/lib/engine/text/lexicon.ts`.

```text
# Old church words
gebenedeit        ɡ ə b eː n eː d aɪˈ t
```

# Rules

- Every phoneme must be in the model's inventory (`de_symbols.json`); otherwise the list is rejected with the line number.
- Copy phonemes from the phoneme panel of the app or the command line output.
- After a change, regenerate the parity fixtures ([decision 0004](../decisions/0004-phoneme-parity-with-python.md)).

How listed words are applied: [decision 0005](../decisions/0005-pronunciation-word-list.md).
