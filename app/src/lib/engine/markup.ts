// The prayer text markup, line by line:
//
//   Gegrüßet seist du, Maria, voll der Gnade, | der Herr ist mit dir.
//   {pause=0.7 speed=0.95 range=0.4} Amen.
//
// | takes a breath (a short pause). A line starting with {…} gets its own settings: a pause before it
// (seconds), a speed factor and a pitch range. Lines without settings that follow each other form a block.
import { sentences } from './text/sentences.ts';

export const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const SETTINGS = /^\s*\{([^}]*)\}\s*(.*)$/;
const SETTINGS_PREFIX = /^\s*\{[^}]*\}\s*/;

export interface Phrase {
	/** The text to speak; a phrase that ends at a breath mark gets a comma, so the voice stays open. */
	text: string;
	/** Seconds of silence before the phrase (from the {pause=…} of its line). */
	before: number;
	/** What follows: a breath (| mark) or the end of a sentence. */
	after: 'breath' | 'sentence';
	/** Speed factor of its line. */
	speed: number;
	/** Pitch range of its line, or null for the reader's setting. */
	range: number | null;
}

/** A written word of the markup with its character offsets (to exclusive). */
export interface MarkupWord {
	word: string;
	from: number;
	to: number;
}

interface Block {
	pause: number;
	speed: number;
	range: number | null;
	text: string;
	own: boolean;
}

export function parseMarkup(markup: string): Phrase[] {
	const blocks: Block[] = [];
	for (const line of markup.split('\n')) {
		const m = line.match(SETTINGS);
		if (m) {
			const settings = Object.fromEntries(
				m[1]
					.trim()
					.split(/\s+/)
					.filter(Boolean)
					.map((kv) => kv.split('='))
			) as Record<string, string | undefined>;
			blocks.push({
				pause: number(settings.pause, 0),
				speed: number(settings.speed, 1),
				range: settings.range !== undefined ? number(settings.range, 1) : null,
				text: m[2],
				own: true
			});
		} else if (blocks.length && (!blocks.at(-1)!.own || !line.trim())) {
			blocks.at(-1)!.text += '\n' + line;
		} else {
			blocks.push({ pause: 0, speed: 1, range: null, text: line, own: false });
		}
	}
	const phrases: Phrase[] = [];
	for (const block of blocks) {
		if (!block.text.trim()) continue;
		let first = true;
		const add = (text: string, after: Phrase['after']) => {
			phrases.push({
				text,
				before: first ? block.pause : 0,
				after,
				speed: block.speed,
				range: block.range
			});
			first = false;
		};
		for (const sentence of sentences(block.text)) {
			const parts = sentence
				.split('|')
				.map((x) => x.trim())
				.filter(Boolean);
			parts.slice(0, -1).forEach((x) => add(/[,;:]$/.test(x) ? x : x + ',', 'breath'));
			if (parts.length) add(parts.at(-1)!, 'sentence');
		}
	}
	return phrases;
}

function number(value: string | undefined, fallback: number): number {
	const n = value === undefined ? NaN : Number(value);
	return Number.isFinite(n) ? n : fallback;
}

/** The written words of a marked-up text, with their offsets; {…} settings are not words. */
export function markupWords(markup: string): MarkupWord[] {
	const words: MarkupWord[] = [];
	let at = 0;
	for (const line of markup.split('\n')) {
		const skip = line.match(SETTINGS_PREFIX)?.[0].length ?? 0;
		for (const m of line.slice(skip).matchAll(WORD)) {
			const from = at + skip + m.index;
			words.push({ word: m[0], from, to: from + m[0].length });
		}
		at += line.length + 1;
	}
	return words;
}

export const countWords = (text: string): number => (text.match(WORD) ?? []).length;

/** The markup as plain reading text pieces: words (with their index) and the text between them. */
export type ReadingPiece = { word: string; index: number } | { text: string };

/** For showing the text: {…} settings and | breath marks are left out. */
export function readingPieces(markup: string): ReadingPiece[] {
	const words = markupWords(markup);
	const pieces: ReadingPiece[] = [];
	const text = (s: string) => {
		const t = s.replace(/\s*\|\s*/g, ' ');
		if (t) pieces.push({ text: t });
	};
	let at = 0;
	let w = 0;
	for (const line of markup.split('\n')) {
		const end = at + line.length;
		at += line.match(SETTINGS_PREFIX)?.[0].length ?? 0;
		for (; w < words.length && words[w].from < end; w++) {
			text(markup.slice(at, words[w].from));
			pieces.push({ word: words[w].word, index: w });
			at = words[w].to;
		}
		text(
			markup
				.slice(at, end)
				.trimEnd()
				.replace(/\s*\|$/, '')
		);
		pieces.push({ text: '\n' });
		at = end + 1;
	}
	return pieces;
}
