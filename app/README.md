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

For a subfolder, build with its path: `BASE_PATH=/prayers npm run build`.

GitHub Pages: every push to `main` is checked, built and published by
[../.github/workflows/pages.yml](../.github/workflows/pages.yml)
([decision 0013](../docs/decisions/0013-github-pages.md)).

## Documentation

- [CLAUDE.md](CLAUDE.md): commands, rules and layout for working on the code.
- [../docs/](../docs/index.md): architecture, decision records and specifications (Open Knowledge Format v0.3).

## Licences

See [Licences](../README.md#licences) in the repository README.
