---
type: Decision
title: "0004 Phonemes identical to the Python front end"
description: "eSpeak NG 1.0.2 is pinned and a parity test guards every change."
status: stable
tags: [engine, testing, espeak]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

tiny-voca-de was trained on phonemes from the Python front end with the npm `espeak-ng` 1.0.2 WebAssembly build. Any difference in phonemes or stress changes how the voice sounds.

# Decision

The TypeScript front end (`src/lib/engine/text/`) is a line-by-line port of the Python code. `espeak-ng` is pinned to exactly 1.0.2. `src/lib/engine/parity.spec.ts` compares 420 texts (all prayer sentences plus training lines) against `fixtures/python.json`, plain and with the word list; every one must match symbol for symbol and stress for stress.

# Consequences

- Never update `espeak-ng` or change the text code without the parity test passing.
- After changing the word list or a prayer, regenerate the fixtures: `../tiny-voca-de/.venv/bin/python tools/python-reference.py` from `prayers/`.
- Quirks of the Python version are kept on purpose (for example "24.12." without a year stays as it is).

# Alternatives considered

- Improving the German text rules in TypeScript only: would drift from what the model knows.

# Record

Proposed by Claude Code in the architecture the project owner approved on 2026-12-02; written down by Claude Code.
