// Text -> phonemes for the model, with the pronunciation word list (the approach of tools/speak_fixed.py).
//
// Listed words are replaced by a stand-in word whose phonemes eSpeak gives the same in any context; the
// sentence is phonemized as a whole (so the stress of the other words stays as it is) and the listed
// phonemes are swapped in for the stand-in.
import type { Lexicon } from './lexicon.ts';
import { escapeRegExp, normalizeDe, normalizeText } from './normalize.ts';
import {
	chunks,
	Inventory,
	NothingToPronounce,
	parseEspeak,
	type Chunk,
	type Phonemes,
	type Stress,
	type TokenPart
} from './phonemes.ts';

export const PLACEHOLDER = 'Zebrafink';

/** eSpeak: many text pieces -> their IPA, one string per piece. */
export type Espeak = (pieces: string[]) => Promise<string[]>;

interface Job {
	text: string;
	found: string[];
	parts: Chunk[];
}

export class Frontend {
	private lexicon: Lexicon = new Map();
	private pattern: RegExp | null = null;
	private mark: string[] | null = null;

	constructor(
		readonly inventory: Inventory,
		private readonly espeak: Espeak,
		lexicon: Lexicon = new Map()
	) {
		this.setLexicon(lexicon);
	}

	get lexiconSize(): number {
		return this.lexicon.size;
	}

	setLexicon(lexicon: Lexicon): void {
		this.lexicon = lexicon;
		const words = [...lexicon.keys()].sort((a, b) => b.length - a.length);
		this.pattern = words.length
			? new RegExp(
					`(?<![\\p{L}\\p{N}_])(${words.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}_])`,
					'giu'
				)
			: null;
	}

	/**
	 * Many texts in one eSpeak run (a few ms instead of one run each). One result per text: its
	 * phonemes, or null when it has nothing to pronounce.
	 */
	async phonemizeMany(texts: string[], { useLexicon = true } = {}): Promise<(Phonemes | null)[]> {
		const pattern = useLexicon ? this.pattern : null;
		if (pattern && !this.mark) {
			const [stand] = await this.phonemizeMany([PLACEHOLDER], { useLexicon: false });
			this.mark = stand!.symbols.slice(1, -1);
		}
		const jobs: Job[] = texts.map((text) => {
			const found = pattern ? [...text.matchAll(pattern)].map((m) => m[0].toLowerCase()) : [];
			const source = found.length ? text.replace(pattern!, PLACEHOLDER) : text;
			return { text, found, parts: chunks(normalizeText(normalizeDe(normalizeText(source)))) };
		});
		const pieces = jobs.flatMap((job) => job.parts.filter(([p]) => !p).map(([, piece]) => piece));
		const ipas = pieces.length ? await this.espeak(pieces) : [];
		let next = 0;
		const results: (Phonemes | null)[] = [];
		const retry: number[] = [];
		for (const job of jobs) {
			const parts = job.parts.map(([punctuation, piece]): TokenPart =>
				punctuation ? [true, piece] : [false, parseEspeak(ipas[next++])]
			);
			let result: Phonemes;
			try {
				result = this.inventory.tokenize(parts);
			} catch (error) {
				if (error instanceof NothingToPronounce) {
					results.push(null);
					continue;
				}
				throw error;
			}
			if (job.found.length) {
				const swapped = this.swap(result, job.found);
				if (!swapped) retry.push(results.length); // the stand-in did not come back cleanly
				result = swapped ?? result;
			}
			results.push(result);
		}
		if (retry.length) {
			const plain = await this.phonemizeMany(
				retry.map((i) => jobs[i].text),
				{ useLexicon: false }
			);
			retry.forEach((i, k) => (results[i] = plain[k]));
		}
		return results;
	}

	private swap(phones: Phonemes, words: string[]): Phonemes | null {
		const mark = this.mark!;
		const symbols: string[] = [];
		const stress: Stress[] = [];
		let i = 0;
		let w = 0;
		while (i < phones.symbols.length) {
			if (mark.every((s, k) => phones.symbols[i + k] === s)) {
				if (w >= words.length) return null;
				for (const [s, level] of this.lexicon.get(words[w++])!) {
					symbols.push(s);
					stress.push(level);
				}
				i += mark.length;
			} else {
				symbols.push(phones.symbols[i]);
				stress.push(phones.stress[i]);
				i++;
			}
		}
		if (w !== words.length) return null;
		return this.inventory.make(symbols, stress, phones.unknown);
	}
}
