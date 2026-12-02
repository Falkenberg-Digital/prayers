---
type: Specification
title: "Prayer markup"
description: "The text format of the prayers: breath marks and per-line settings."
status: stable
tags: [format, content]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# Format

Plain UTF-8 text, line by line. Implemented in `src/lib/engine/markup.ts` (`parseMarkup`) and in `tools/speak_fixed.py`.

- `|` takes a breath: the text is cut into phrases there, with a pause of the reader's breath setting (default 0.3 s). A phrase before a breath mark that does not end in `,` `;` or `:` gets a comma, so the voice does not fall as at a sentence end.
- A sentence end (`.` `!` `?` `…`, not after an abbreviation or number) gives a pause of the sentence setting (default 0.5 s).
- A line may start with settings in braces: `{pause=0.7 speed=0.95 range=0.4}`.
  - `pause`: seconds of silence before the line.
  - `speed`: factor multiplied with the reader's speed.
  - `range`: pitch range for the line, replacing the reader's setting.
- Lines without settings that follow each other form one block; a line with settings starts its own block.

# Example

```text
Gegrüßet seist du, Maria, voll der Gnade, | der Herr ist mit dir.
{pause=0.7 speed=0.95 range=0.4} Amen.
```

# Words

The written words of a text are the matches of `[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*` outside the `{…}` settings, numbered from 0 (`markupWords`). These numbers are the `i` of the [word timings](/specs/word-timings.md).
