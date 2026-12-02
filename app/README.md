# Gebete hören

German Catholic prayers read aloud by [tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de), a 4.5M
parameter German voice, entirely in the browser. The word being spoken is underlined; recordings can be
downloaded as WAV with word timings (JSON) and subtitles (WebVTT).

## Setup

Needs Node.js 22.17 or later, and a clone of tiny-voca-de with its release files next to this repository
(see [../README.md](../README.md)).

```bash
npm install
npm run dev
```

## Deploy

```bash
npm run build
```

Upload everything in `build/` (including `.htaccess`) to the web root of the webspace. No server-side code
is needed. The first visit downloads about 38 MB (the voice and eSpeak), which the browser then caches.

## Documentation

- [CLAUDE.md](CLAUDE.md): commands, rules and layout for working on the code.
- [../docs/](../docs/index.md): architecture, decision records and specifications (Open Knowledge Format v0.3).

## Licences

Model: tiny-voca-de (Apache-2.0). Phonemes: eSpeak NG (GPL-3.0; publishing the site distributes it).
Runtime: ONNX Runtime Web (MIT). The audio carries an inaudible mark that identifies it as AI-generated.
