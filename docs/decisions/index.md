# Decisions

- [0001 Static site on the PHP webspace](0001-static-site-on-php-webspace.md) - The app is built into static files; no Node.js runs on the server.
- [0002 Svelte 5 and TypeScript](0002-svelte-and-typescript.md) - SvelteKit with Svelte 5 runes and strict TypeScript, chosen over React.
- [0003 Engine in a Web Worker, free of UI code](0003-engine-in-a-web-worker.md) - Text front end, eSpeak and the model run in one worker behind a typed protocol.
- [0004 Phonemes identical to the Python front end](0004-phoneme-parity-with-python.md) - eSpeak NG 1.0.2 is pinned and a parity test guards every change.
- [0005 Pronunciation word list with a stand-in word](0005-pronunciation-word-list.md) - Old church words get fixed phonemes without changing the stress of their neighbours.
- [0006 Storage behind one interface](0006-storage-interface.md) - Browser storage now; the PHP and MariaDB API can replace it later.
- [0007 One ONNX Runtime thread, loaded at runtime](0007-one-onnx-thread.md) - Fast enough, and the site needs no cross-origin isolation headers.
- [0008 Word timings from the model's durations](0008-word-timings.md) - Highlighting and the JSON and WebVTT exports use the model's own sound lengths.
- [0009 Breath marks, calm defaults and breath removal](0009-breath-marks-and-calm-defaults.md) - How prayers are paced so they sound calm and natural.
- [0010 Single prayers, no composed Rosary](0010-single-prayers-only.md) - Each prayer stands alone; the Rosary flow and its mysteries were removed for now.
- [0011 Prayer texts live in the app](0011-content-lives-in-the-app.md) - One copy of the texts and word list, used by the app and the command line tool.
- [0012 Own repository next to tiny-voca-de](0012-own-repository-next-to-tiny-voca-de.md) - Our work lives in prayers/; tiny-voca-de stays an untouched clone, pinned by commit and checksums.
- [0013 Published on GitHub Pages](0013-github-pages.md) - A GitHub Actions workflow checks, builds and publishes the site on every push to main.
