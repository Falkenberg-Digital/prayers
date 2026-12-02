import { describe, expect, it } from 'vitest';
import { trimBreath, wavFile } from './dsp.ts';
import { countWords, markupWords, parseMarkup, readingPieces } from './markup.ts';
import { spokenWords, spread, toTimings, toVtt, wordAt } from './timing.ts';
import { LexiconError, parseLexicon } from './text/lexicon.ts';
import { cardinal, normalizeDe, ordinal } from './text/normalize.ts';
import { finished, sentences } from './text/sentences.ts';

const AMEN = 'Gegrüßet seist du, | der Herr ist mit dir.\n{pause=0.7 speed=0.95 range=0.4} Amen.';

describe('markup', () => {
	it('splits phrases at breath marks and lines with settings', () => {
		expect(parseMarkup(AMEN)).toEqual([
			{ text: 'Gegrüßet seist du,', before: 0, after: 'breath', speed: 1, range: null },
			{ text: 'der Herr ist mit dir.', before: 0, after: 'sentence', speed: 1, range: null },
			{ text: 'Amen.', before: 0.7, after: 'sentence', speed: 0.95, range: 0.4 }
		]);
	});

	it('adds a comma at a breath without one', () => {
		expect(parseMarkup('Vater unser | im Himmel.')[0].text).toBe('Vater unser,');
	});

	it('finds written words with offsets, skipping settings', () => {
		const words = markupWords(AMEN);
		expect(words.map((w) => w.word)).toEqual([
			'Gegrüßet',
			'seist',
			'du',
			'der',
			'Herr',
			'ist',
			'mit',
			'dir',
			'Amen'
		]);
		const amen = words.at(-1)!;
		expect(AMEN.slice(amen.from, amen.to)).toBe('Amen');
		expect(countWords("Wie geht's dir?")).toBe(3);
	});

	it('shows the text without settings and breath marks', () => {
		const text = readingPieces(AMEN)
			.map((p) => ('word' in p ? p.word : p.text))
			.join('');
		expect(text).toBe('Gegrüßet seist du, der Herr ist mit dir.\nAmen.\n');
	});
});

describe('timing', () => {
	it('times spoken words from token durations', () => {
		const symbols = ['<bos>', 'a', 'b', '<sp>', 'c', ',', '<eos>'];
		expect(spokenWords(symbols, [2, 1, 1, 0, 3, 1, 2], 10)).toEqual([
			{ start: 20, end: 40 },
			{ start: 40, end: 70 }
		]);
	});

	it('maps one to one when counts agree, evenly otherwise', () => {
		const spoken = [
			{ start: 0, end: 10 },
			{ start: 10, end: 30 }
		];
		expect(spread(2, spoken)).toEqual(spoken);
		expect(spread(1, spoken)).toEqual([{ start: 0, end: 30 }]);
		expect(spread(4, spoken)).toEqual([
			{ start: 0, end: 5 },
			{ start: 5, end: 10 },
			{ start: 10, end: 20 },
			{ start: 20, end: 30 }
		]);
	});

	it('finds the word at a time and holds it into short pauses', () => {
		const words = [
			{ i: 0, start: 0, end: 1 },
			{ i: 1, start: 1, end: 2 }
		];
		expect(wordAt(words, 0.5)).toBe(0);
		expect(wordAt(words, 2.2)).toBe(1);
		expect(wordAt(words, 3)).toBeNull();
		expect(wordAt(words, -1)).toBeNull();
	});

	it('writes WebVTT with a time before every word', () => {
		const text = 'Vater unser | im Himmel.';
		const words = [0, 1, 2, 3].map((i) => ({ i, start: i, end: i + 1, phrase: i < 2 ? 0 : 1 }));
		const vtt = toVtt(toTimings(text, words, 4, 'x.wav'));
		expect(vtt).toContain('00:00:00.000 --> 00:00:02.000\nVater <00:00:01.000>unser');
		expect(vtt).toContain('00:00:02.000 --> 00:00:04.000\nim <00:00:03.000>Himmel.');
	});
});

describe('word list', () => {
	const phones = new Set(['ɡ', 'ə', 'b', 'eː', 'n', 'd', 'aɪ', 't']);
	it('reads words, phonemes and stress', () => {
		const lexicon = parseLexicon('# comment\nGebenedeit  ɡ ə b eː n eː d aɪˈ t\n', phones);
		expect(lexicon.get('gebenedeit')?.at(-2)).toEqual(['aɪ', 1]);
	});
	it('names the line of an unknown phoneme', () => {
		expect(() => parseLexicon('\nwort  x', phones)).toThrow(LexiconError);
		expect(() => parseLexicon('\nwort  x', phones)).toThrow('line 2');
	});
});

describe('German text', () => {
	it('reads numbers, dates and times', () => {
		expect(cardinal(1999)).toBe('eintausendneunhundertneunundneunzig');
		expect(ordinal(3)).toBe('dritten');
		expect(normalizeDe('Am 24.12.2026 um 18:30 Uhr')).toBe(
			'Am vierundzwanzigsten Dezember 2026 um achtzehn Uhr dreißig'
		);
	});
	it('splits sentences, not at abbreviations', () => {
		expect(sentences('Das ist z. B. gut. Dann gehen wir.')).toEqual([
			'Das ist z. B. gut.',
			'Dann gehen wir.'
		]);
		expect(finished('Amen')).toBe('Amen.');
	});
});

describe('audio', () => {
	it('keeps the length when removing the breath', () => {
		const wave = new Float32Array(24000).map((_, i) =>
			i < 12000 ? Math.sin(i / 10) : (Math.random() - 0.5) * 0.02
		);
		const out = trimBreath(wave, 24000);
		expect(out.length).toBe(wave.length);
		expect(Math.max(...out.slice(13000).map(Math.abs))).toBe(0);
	});
	it('writes a WAV header with the AI-generated note', async () => {
		const bytes = new Uint8Array(await wavFile(new Float32Array(10), 24000).arrayBuffer());
		const head = new TextDecoder().decode(bytes.slice(0, 100));
		expect(head.startsWith('RIFF')).toBe(true);
		expect(head).toContain('AI-generated speech');
	});
});
