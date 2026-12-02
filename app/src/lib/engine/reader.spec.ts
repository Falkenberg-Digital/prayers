import { describe, expect, it } from 'vitest';
import { Reader, DEFAULT_SETTINGS, type Synthesizer } from './reader.ts';
import type { Frontend } from './text/frontend.ts';
import type { Phonemes } from './text/phonemes.ts';

// A front end that makes one phoneme per letter, with <sp> between words.
const frontend = {
	phonemizeMany: (texts: string[]) =>
		Promise.resolve(
			texts.map((text): Phonemes => {
				const symbols = ['<bos>'];
				for (const word of text.match(/\p{L}+/gu) ?? []) {
					if (symbols.length > 1) symbols.push('<sp>');
					symbols.push(...word);
				}
				symbols.push('.', '<eos>');
				return { symbols, ids: symbols.map(() => 1), stress: symbols.map(() => 0), unknown: [] };
			})
		)
} as unknown as Frontend;

// A model whose every token lasts one frame of 100 samples.
const model: Synthesizer = {
	rate: 1000,
	hop: 100,
	maxTokens: 512,
	voices: ['DE-F'],
	synthesize: (p) =>
		Promise.resolve({ audio: new Float32Array(p.ids.length * 100), durations: p.ids.map(() => 1) })
};

describe('Reader', () => {
	it('times words in the whole recording, even when pieces are transferred away', async () => {
		const reader = new Reader(frontend, model);
		const pieces: { at: number; length: number }[] = [];
		const settings = { ...DEFAULT_SETTINGS, trimBreath: false, breakPause: 0.5, sentencePause: 1 };
		const result = await reader.read('ab cd, | ef.\n{pause=2} gh.', settings, (piece) => {
			pieces.push({ at: piece.at, length: piece.audio.length });
			structuredClone(piece.audio, { transfer: [piece.audio.buffer] }); // as postMessage does
		});
		// Phrase 1: <bos> a b <sp> c d , <eos> = 8 frames (0.8 s), then 0.5 s breath.
		// Phrase 2: <bos> e f . <eos> = 5 frames, then 1 s. Pause 2 s. Phrase 3: 5 frames, then 1 s.
		expect(pieces.map((p) => p.at)).toEqual([0, 0.8, 1.3, 1.8, 2.8, 4.8, 5.3]);
		expect(result.words.map((w) => [w.i, w.start, w.end])).toEqual([
			[0, 0.1, 0.3],
			[1, 0.4, 0.6],
			[2, 1.4, 1.6],
			[3, 4.9, 5.1]
		]);
		expect(result.samples).toBe(6300);
	});
});
