---
type: Decision
title: "0012 Own repository next to tiny-voca-de"
description: "Our work lives in prayers/; tiny-voca-de stays an untouched clone, pinned by commit and checksums."
status: stable
tags: [repository, dependencies]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

The app, the command line tool and their outputs grew inside a clone of [tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de) as untracked folders (`app/`, `out/`, `web/`). They could not be versioned there, and a `git clean` or a fresh clone would have deleted them. The upstream files were never changed.

Our work needs only a few things from tiny-voca-de: the model files (`weights/tiny-voca-de.onnx`, `.json`, `.pt`), the phoneme table (`src/tiny_voca/de_symbols.json`), the training scripts for the parity texts, and the Python package with its environment for the command line tools.

# Decision

- Our work is its own git repository, `prayers/`, next to the clone:

  ```text
  voice/
    prayers/        app/, docs/, tools/, upstream.json (ours)
    tiny-voca-de/   upstream clone with weights/ and .venv/, never edited
  ```

- The clone is found through `TINY_VOCA_DIR` (default `../tiny-voca-de`).
- `upstream.json` pins the upstream commit and release and the SHA-256 of each file we use. `app/scripts/vendor.mjs` and `tools/upstream.py` refuse files that differ, so a new voice cannot slip past the [parity test](/decisions/0004-phoneme-parity-with-python.md).
- The Python tools run with the clone's environment: `../tiny-voca-de/.venv/bin/python tools/speak_fixed.py`.
- The superseded plain JavaScript version (`web/`) was removed; rendered audio in `out/` is not committed.

# Consequences

- Updating the voice: pull the clone, download the new release, update `upstream.json`, regenerate the parity fixtures and check the prayers by ear.
- A new machine needs both folders side by side, the release files in `tiny-voca-de/weights/` and its Python environment.
- The parity test reads the model files from `app/static/model/`, which `npm test` copies and checks first.

# Alternatives considered

- Staying inside the clone: no version control for our work, and upstream updates mix with our files.
- A git submodule: the weights are release downloads, not in upstream git, so a submodule would not bring the model and adds friction.
- Committing the model files: about 36 MB in every clone of our repository, and the licence notice would need care; the checksums give the same safety.

# Record

Proposed by Claude Code and approved by the project owner on 2026-12-02, who chose the name `prayers`.
