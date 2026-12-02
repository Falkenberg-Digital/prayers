---
type: Decision
title: "0011 Prayer texts live in the app"
description: "One copy of the texts and word list, used by the app and the command line tool."
status: stable
tags: [content]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

Before [0012](/decisions/0012-own-repository-next-to-tiny-voca-de.md) the command line tool lived in an `out/` folder with its own copies of the prayers and the word list, and the first web version had copies too, so the texts could drift apart.

# Decision

The texts live in `app/src/lib/content/prayers/*.txt` and `app/src/lib/content/lexicon.txt`, bundled into the app at build time. The command line tool (`tools/speak_fixed.py`) reads the same files: its word list defaults to `app/src/lib/content/lexicon.txt`, and prayers are passed by path.

"Eigener Text" (own text) is an entry in `PRAYERS` without a file (`own: true`): the visitor types the text, which is kept only while the tab is open, like edits to the other prayers.

# Consequences

- Edit prayers and the word list only in `app/src/lib/content/`.
- After changing them, regenerate the parity fixtures ([0004](/decisions/0004-phoneme-parity-with-python.md)).
- Pages use only `PRAYERS` and `findPrayer`, so the app could later get texts from the database without changing them. But the parity fixtures and the command line tool read the files directly. If texts move into MariaDB, either the files stay the source and are loaded into the database, or the tools need an export from it. Decide this in a new record when it comes.

# Alternatives considered

- Keeping the command line tool's folder as the source and copying at build time: two places to look, and the copy step is easy to forget.

# Record

Made by Claude Code during the migration on 2026-12-02, from what testing showed. Reviewed by Claude Code on 2026-12-02 (context after the move, the database consequence, own text) and accepted by the project owner with these revisions.
