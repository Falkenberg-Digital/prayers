// eSpeak output -> the model's phoneme tokens with stress: a port of the German path of src/tiny_voca/text.py.

export class NothingToPronounce extends Error {}

export const PAD = '<pad>';
export const BOS = '<bos>';
export const EOS = '<eos>';
export const SP = '<sp>';
export const UNK = '<unk>';
export const PUNCTUATION = [',', '.', '?', '!', ';', ':', '"', "'", '(', ')', '—', '…'] as const;
const PUNCT_SET = new Set<string>(PUNCTUATION);
export const STRESS_MARKS: Record<string, Stress> = { ˈ: 1, ˌ: 2 };
const TITLE_ABBREVIATIONS = new Set([
	'mr',
	'mrs',
	'ms',
	'dr',
	'prof',
	'st',
	'jr',
	'sr',
	'vs',
	'etc'
]);
const LANGUAGE_TAG = /\((?:_?[a-z0-9]_?){2,3}(?:-(?:_?[a-z0-9]_?)+)*\)/g;

export const isAlnum = (c: string): boolean => /[\p{L}\p{N}]/u.test(c);
const isAlpha = (c: string) => /\p{L}/u.test(c);
const isDigit = (c: string) => /\p{Nd}/u.test(c);

/** 0: no stress, 1: primary, 2: secondary. */
export type Stress = 0 | 1 | 2;
/** One phoneme of a word as eSpeak gives it, with its stress. */
export type Unit = [phone: string, stress: Stress];

/** A text as the model reads it: token symbols, their ids and stress, and phonemes it did not know. */
export interface Phonemes {
	symbols: string[];
	ids: number[];
	stress: Stress[];
	unknown: string[];
}

/** weights/tiny-voca-de.json */
export interface ModelMeta {
	sample_rate: number;
	hop: number;
	voices: string[];
	symbols: string[];
	max_tokens: number;
}

/** src/tiny_voca/de_symbols.json */
export interface SymbolTable {
	consonants: string[];
	vowels: string[];
	fallback: Record<string, string[]>;
}

/** A chunk of text: [true, punctuation mark] or [false, text between marks]. */
export type Chunk = [punctuation: boolean, text: string];

/** Cuts text at punctuation the model has a token for (not inside numbers, words like "geht's" or "Dr."). */
export function chunks(text: string): Chunk[] {
	const out: Chunk[] = [];
	let start = 0;
	const chars = [...text];
	for (let i = 0; i < chars.length; i++) {
		const char = chars[i];
		if (!PUNCT_SET.has(char)) continue;
		const previous = i ? chars[i - 1] : '';
		const following = i + 1 < chars.length ? chars[i + 1] : '';
		if (char === "'" && previous && following && isAlnum(previous) && isAlnum(following)) continue;
		if (',.:'.includes(char) && previous && following && isDigit(previous) && isDigit(following))
			continue;
		if (char === '.') {
			const word = chars
				.slice(0, i)
				.join('')
				.match(/([A-Za-z]+)$/);
			if (word && TITLE_ABBREVIATIONS.has(word[1].toLowerCase())) continue;
			if (previous && following && isAlpha(previous) && isAlpha(following)) continue;
		}
		const piece = chars.slice(start, i).join('').trim();
		if (piece) out.push([false, piece]);
		out.push([true, char]);
		start = i + 1;
	}
	const rest = chars.slice(start).join('').trim();
	if (rest) out.push([false, rest]);
	return out;
}

/** eSpeak's IPA output (phonemes joined by _, words by spaces) -> words of units. */
export function parseEspeak(output: string): Unit[][] {
	const words: Unit[][] = [];
	for (const word of output.replace(LANGUAGE_TAG, '').split(/\s+/).filter(Boolean)) {
		const units: Unit[] = [];
		for (let unit of word.split('_')) {
			let stress: Stress = 0;
			for (const [mark, level] of Object.entries(STRESS_MARKS)) {
				if (unit.includes(mark)) {
					stress = stress || level;
					unit = unit.replaceAll(mark, '');
				}
			}
			unit = [...unit].filter((c) => !/\p{Cf}/u.test(c) && c !== '(' && c !== ')').join('');
			if (unit) units.push([unit, stress]);
		}
		if (units.length) words.push(units);
	}
	return words;
}

export type TokenPart = [true, string] | [false, Unit[][]];

/** The model's phoneme inventory: maps eSpeak phonemes onto it and makes token ids. */
export class Inventory {
	readonly symbols: string[];
	readonly phones: Set<string>;
	private readonly ids: Map<string, number>;
	private readonly vowels: Set<string>;
	private readonly fallback: Record<string, string[]>;

	constructor(meta: ModelMeta, table: SymbolTable) {
		this.symbols = meta.symbols;
		this.ids = new Map(this.symbols.map((s, i) => [s, i]));
		this.phones = new Set([...table.consonants, ...table.vowels]);
		this.vowels = new Set(table.vowels);
		this.fallback = table.fallback;
		const expected = [PAD, BOS, EOS, SP, UNK, ...PUNCTUATION, ...table.consonants, ...table.vowels];
		if (expected.join(' ') !== this.symbols.join(' '))
			throw new Error('the model symbols differ from de_symbols.json');
	}

	canonical(phone: string): string[] | null {
		if (this.phones.has(phone)) return [phone];
		if (phone in this.fallback) return this.fallback[phone];
		const stripped = phone.normalize('NFD').replace(/\p{M}/gu, '');
		for (const candidate of [stripped, stripped.replaceAll('ː', ''), stripped + 'ː']) {
			if (candidate !== phone && this.phones.has(candidate)) return [candidate];
			if (candidate !== phone && candidate in this.fallback) return this.fallback[candidate];
		}
		return null;
	}

	tokenize(parts: TokenPart[]): Phonemes {
		const symbols = [BOS];
		const stress: Stress[] = [0];
		const unknown: string[] = [];
		for (const part of parts) {
			if (part[0]) {
				if (symbols.at(-1) !== part[1]) {
					symbols.push(part[1]);
					stress.push(0);
				}
				continue;
			}
			for (const word of part[1]) {
				const last = symbols.at(-1)!;
				if (this.phones.has(last) || last === UNK) {
					symbols.push(SP);
					stress.push(0);
				}
				for (const [phone, level] of word) {
					let mapped = this.canonical(phone);
					if (mapped === null) {
						unknown.push(phone);
						mapped = [UNK];
					}
					let carrier = mapped.findIndex((item) => this.vowels.has(item));
					if (carrier < 0) carrier = 0;
					mapped.forEach((item, index) => {
						symbols.push(item);
						stress.push(index === carrier ? level : 0);
					});
				}
			}
		}
		symbols.push(EOS);
		stress.push(0);
		if (!symbols.some((s) => this.phones.has(s) || s === UNK))
			throw new NothingToPronounce('the text has nothing to pronounce');
		return this.make(symbols, stress, unknown);
	}

	make(symbols: string[], stress: Stress[], unknown: string[] = []): Phonemes {
		const ids = symbols.map((s) => {
			const id = this.ids.get(s);
			if (id === undefined) throw new Error(`unknown symbol ${s}`);
			return id;
		});
		return { symbols, ids, stress, unknown };
	}
}

/** Phonemes as text, with ˈ/ˌ after stressed symbols (the format of the word list). */
export const showPhonemes = (p: Phonemes): string =>
	p.symbols.map((s, i) => s + (p.stress[i] === 1 ? 'ˈ' : p.stress[i] === 2 ? 'ˌ' : '')).join(' ');
