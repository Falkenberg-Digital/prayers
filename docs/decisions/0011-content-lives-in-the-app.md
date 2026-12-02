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

The prayers and the word list existed in `out/` for the command line tool and were copied into the first web version, so two copies could drift apart.

# Decision

The texts live in `app/src/lib/content/prayers/*.txt` and `app/src/lib/content/lexicon.txt`, bundled into the app at build time. The command line tool (`tools/speak_fixed.py`) reads the same files: its word list defaults to `app/src/lib/content/lexicon.txt`, and prayers are passed by path. (Until [0012](/decisions/0012-own-repository-next-to-tiny-voca-de.md), `out/` held symbolic links to them.)

# Consequences

- Edit prayers and the word list only in `app/src/lib/content/`.
- After changing them, regenerate the parity fixtures ([0004](/decisions/0004-phoneme-parity-with-python.md)).
- Later the texts may come from the database; pages already use only `PRAYERS` and `findPrayer`.

# Alternatives considered

- Keeping `out/` as the source and copying at build time: two places to look, and the copy step is easy to forget.

# Record

Made by Claude Code during the migration on 2026-12-02, from what testing showed; not yet reviewed by the project owner.
