// The pronunciation word list: words eSpeak gets wrong, with the phonemes to use instead.
//
//   # comment
//   gebenedeit   ɡ ə b eː n eː d aɪˈ t       (ˈ / ˌ after the vowel with main / secondary stress)
//
// Matching ignores upper and lower case and only takes whole words.
import { STRESS_MARKS, type Stress, type Unit } from './phonemes.ts';

export type Lexicon = Map<string, Unit[]>;

export class LexiconError extends Error {
	constructor(
		readonly line: number,
		message: string
	) {
		super(`word list line ${line}: ${message}`);
	}
}

/** phones: the model's phoneme inventory, to reject phonemes it cannot speak. */
export function parseLexicon(source: string, phones: ReadonlySet<string>): Lexicon {
	const lexicon: Lexicon = new Map();
	source.split('\n').forEach((raw, index) => {
		const line = raw.split('#')[0].trim();
		if (!line) return;
		const [word, ...rest] = line.split(/\s+/);
		const entry = rest.map((phone): Unit => {
			const level: Stress = STRESS_MARKS[phone.at(-1)!] ?? 0;
			const bare = phone.replace(/[ˈˌ]+$/u, '');
			if (!phones.has(bare))
				throw new LexiconError(index + 1, `"${bare}" is not a phoneme of the model`);
			return [bare, level];
		});
		if (entry.length) lexicon.set(word.toLowerCase(), entry);
	});
	return lexicon;
}
