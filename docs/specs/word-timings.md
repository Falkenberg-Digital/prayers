---
type: Specification
title: "Word timings"
description: "The JSON and WebVTT files that say when each word is spoken."
status: stable
tags: [format, timing, export]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# JSON

```json
{
  "format": "tiny-voca-de word timings 1",
  "audio": "ave-maria-DE-F.wav",
  "duration": 21.233,
  "text": "<the marked-up text>",
  "words": [
    {
      "i": 0,
      "word": "Gegrüßet",
      "from": 0,
      "to": 8,
      "start": 0.213,
      "end": 0.811,
      "phrase": 0
    }
  ]
}
```

- `format`: always this string; readers check it (`isTimings`).
- `text`: the [marked-up text](/specs/prayer-markup.md) that was read.
- `words[].i`: index of the written word in `text`; `from` and `to` are its character offsets (end exclusive).
- `start`, `end`: seconds in the audio, rounded to milliseconds.
- `phrase`: number of the phrase, counting from 0.

# WebVTT

One cue per phrase, with a timestamp tag before every word but the first:

```text
1
00:00:00.213 --> 00:00:02.859
Gegrüßet <00:00:00.811>seist <00:00:01.141>du, <00:00:01.248>Maria, …
```

# Re-applying

Show the text with `ReadingView` (or `readingPieces`) and call `wordAt(words, audio.currentTime)` every frame; see `src/routes/player/+page.svelte`. Implementation: `src/lib/engine/timing.ts`; why: [decision 0008](/decisions/0008-word-timings.md).
