// Sentence splitting as in src/tiny_voca/infer.py: the model reads one sentence per call.
import { isAlnum } from './phonemes.ts';

const SPACE = /[\s\uFEFF]+/g;
const SENTENCE_END = /(?:(?<=[.!?…])|(?<=[.!?…]["')\]“»]))\s+(?=["'([„»]?[A-ZÄÖÜ0-9])/u;
const NOT_AN_END_DE =
	/(?:(?:^|(?<=[\s(]))(?:ca|bzw|usw|vgl|ggf|evtl|inkl|exkl|zzgl|bspw|sog|nr|str|tel|abs|hr|fr|dr|prof|st|mio|mrd|jh|jan|feb|mär|apr|jun|jul|aug|sep|sept|okt|nov|dez|[a-zäöü])|\d)\.$/iu;
const CLAUSE_END = /(?<=[,;:—])\s+/u;
const TEXT_END = /[\s\uFEFF]+$/u;
const CLOSING = `"'”’)]»`;

/** Text -> sentences; a full stop after an abbreviation, a single letter or a number does not end one. */
export function sentences(text: string): string[] {
	const parts: string[] = [];
	let current = '';
	for (const piece of text.replace(SPACE, ' ').trim().split(SENTENCE_END)) {
		current = current ? `${current} ${piece}` : piece;
		if (!NOT_AN_END_DE.test(current)) {
			parts.push(current);
			current = '';
		}
	}
	if (current) parts.push(current);
	return parts.filter((part) => [...part].some(isAlnum));
}

/** A text that ends without a mark gets a full stop, so the voice falls at the end. */
export function finished(text: string): string {
	const body = text.replace(TEXT_END, '');
	if (!body) return text;
	const last = body.split(/[\s\uFEFF]+/u).at(-1)!;
	let marked: boolean;
	if ([...last].some(isAlnum)) {
		let trimmed = last;
		while (trimmed && CLOSING.includes(trimmed.at(-1)!)) trimmed = trimmed.slice(0, -1);
		marked = '.!?…,;:'.includes(trimmed.slice(-1)) && trimmed.slice(-1) !== '';
	} else {
		marked = [...last].some((c) => '.!?…'.includes(c)) || [',', ';', ':'].includes(last);
	}
	return marked ? text : body + '.';
}

/** A sentence too long for one call, cut after commas, or else in the middle between words. */
export function shorter(text: string): string[] {
	const pieces = text.split(CLAUSE_END);
	if (pieces.length > 1) return pieces;
	const words = text.split(' ');
	if (words.length < 2) return [];
	const half = Math.floor((words.length + 1) / 2);
	return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
}
