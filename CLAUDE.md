# Prayers

German Catholic prayers read aloud by the tiny-voca-de voice, aimed at an app for learning the German
prayers. Setup and layout: [README.md](README.md).

- **The app is in `app/`. Before working on it, read [app/CLAUDE.md](app/CLAUDE.md).**
- **Decisions, architecture and specs** are in [docs/](docs/index.md) (Open Knowledge Format v0.3). Check the
  [decisions](docs/decisions/index.md) before changing an approach, and record new ones there. Run
  `npm run docs:check` in `app/` after editing docs.
- **tiny-voca-de is a dependency, not our code.** It is the clone at `../tiny-voca-de` (or `TINY_VOCA_DIR`).
  Never edit it. `upstream.json` pins its commit and the checksums of the files we use
  ([0012](docs/decisions/0012-own-repository-next-to-tiny-voca-de.md)).
- **Python tools** in `tools/` run with the clone's environment, from this folder:
  `../tiny-voca-de/.venv/bin/python tools/speak_fixed.py ...`. Rendered audio goes to `out/` (not committed).
- Training the voice needs a CUDA GPU; this machine has none.
