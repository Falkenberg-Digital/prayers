# Prayers

German Catholic prayers read aloud by [tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de), a small
German text-to-speech model: a browser app and command line tools. Direction: a learning app for
non-native speakers ([docs/product-direction.md](docs/product-direction.md)).

## ▶ [Try it in your browser](https://falkenberg-digital.github.io/prayers/)

Pick a prayer and press **Read aloud**: the voice runs entirely in your browser tab and underlines each word
as it is spoken. Nothing is sent anywhere. The first visit downloads the voice (about 38 MB) once.

Start with the [Ave Maria](https://falkenberg-digital.github.io/prayers/gebet/ave-maria/).

## What is in this repository

- [app/](app/README.md): the prayer reader, a static SvelteKit site that runs the voice in the browser.
- [tools/](tools/): `speak_fixed.py` renders a prayer to WAV with word timings; `python-reference.py` writes
  the parity fixtures of the app.
- [docs/](docs/index.md): architecture, decision records and specifications (Open Knowledge Format v0.3).
- `upstream.json`: the tiny-voca-de version this work is tested against.

## Setup

This repository uses tiny-voca-de from a clone next to it (or wherever `TINY_VOCA_DIR` points), which is
never edited ([decision 0012](docs/decisions/0012-own-repository-next-to-tiny-voca-de.md)):

```bash
cd ..
git clone https://github.com/marselnenaj/tiny-voca-de
cd tiny-voca-de
git checkout be4f932
gh release download v0.1.1 --dir weights --pattern 'tiny-voca-de.*'
```

Set up its Python environment as its README describes (`.venv/` with the package installed). Then:

```bash
cd ../prayers/app
npm install
npm run dev
```

Render a prayer from the command line (from this folder):

```bash
../tiny-voca-de/.venv/bin/python tools/speak_fixed.py --voice DE-F --text-file app/src/lib/content/prayers/ave-maria.txt --output out/ave-maria-DE-F.wav --timings out/ave-maria-DE-F.json
```

## Licences

Model: tiny-voca-de (Apache-2.0). Phonemes: eSpeak NG (GPL-3.0; publishing the site distributes it).
Runtime: ONNX Runtime Web (MIT). The audio carries an inaudible mark that identifies it as AI-generated.
