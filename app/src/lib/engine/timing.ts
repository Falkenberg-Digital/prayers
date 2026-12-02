// Word timings: when each written word is spoken. See docs/specs/word-timings.md.
//
// The model returns, for every token, how many frames (of `hop` samples) it lasts. The tokens of one
// spoken word sit between word breaks (<sp>, punctuation, <bos>, <eos>). Spoken words are matched to the
// written words of the phrase: one to one when the counts agree, else spread evenly (eSpeak may read
// "12,50" or "Dr." as several words).
import { markupWords } from './markup.ts';
import { BOS, EOS, PAD, PUNCTUATION, SP } from './text/phonemes.ts';

export const TIMINGS_FORMAT = 'tiny-voca-de word timings 1';
const BREAKS = new Set<string>([BOS, EOS, SP, PAD, ...PUNCTUATION]);

/** A span in samples. */
export interface Span {
	start: number;
	end: number;
}

/** A written word in the recording: its index in markupWords(text), seconds, and its phrase number. */
export interface WordTime {
	i: number;
	start: number;
	end: number;
	phrase: number;
}

/** The exported file. from/to are character offsets in text; start/end are seconds in the audio. */
export interface Timings {
	format: typeof TIMINGS_FORMAT;
	audio: string;
	duration: number;
	text: string;
	words: (WordTime & { word: string; from: number; to: number })[];
}

/** Spoken words of one utterance, in samples from its start. */
export function spokenWords(
	symbols: readonly string[],
	durations: readonly number[],
	hop: number
): Span[] {
	const words: Span[] = [];
	let t = 0;
	let current: Span | null = null;
	symbols.forEach((s, k) => {
		const length = durations[k] * hop;
		if (BREAKS.has(s)) current = null;
		else if (current) current.end = t + length;
		else words.push((current = { start: t, end: t + length }));
		t += length;
	});
	return words;
}

/** n written words over the spoken words. */
export function spread(n: number, spoken: readonly Span[]): Span[] {
	const g = spoken.length;
	if (!n || !g) return [];
	const at = (x: number, end: boolean) => {
		if (end && Number.isInteger(x) && x > 0) return spoken[x - 1].end;
		const k = Math.min(Math.floor(x), g - 1);
		const frac = Math.min(x - k, 1);
		return spoken[k].start + frac * (spoken[k].end - spoken[k].start);
	};
	return Array.from({ length: n }, (_, i) => ({
		start: at((i * g) / n, false),
		end: at(((i + 1) * g) / n, true)
	}));
}

const round = (x: number) => Math.round(x * 1000) / 1000;

export function toTimings(
	text: string,
	words: readonly WordTime[],
	duration: number,
	audio: string
): Timings {
	const written = markupWords(text);
	return {
		format: TIMINGS_FORMAT,
		audio,
		duration: round(duration),
		text,
		words: words.map((w) => ({
			i: w.i,
			word: written[w.i]?.word ?? '',
			from: written[w.i]?.from ?? -1,
			to: written[w.i]?.to ?? -1,
			start: round(w.start),
			end: round(w.end),
			phrase: w.phrase
		}))
	};
}

export function isTimings(value: unknown): value is Timings {
	const t = value as Partial<Timings> | null;
	return (
		!!t &&
		t.format === TIMINGS_FORMAT &&
		typeof t.text === 'string' &&
		Array.isArray(t.words) &&
		t.words.every(
			(w) => typeof w.i === 'number' && typeof w.start === 'number' && typeof w.end === 'number'
		)
	);
}

const stamp = (seconds: number) => {
	const ms = Math.round(seconds * 1000);
	const pad = (n: number, width = 2) => String(n).padStart(width, '0');
	return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
};

/** WebVTT: one cue per phrase, with a timestamp before every word (karaoke style). */
export function toVtt(t: Timings): string {
	const cues: Timings['words'][] = [];
	let phrase = -1;
	for (const w of t.words) {
		if (w.phrase !== phrase) cues.push([]);
		phrase = w.phrase;
		cues.at(-1)!.push(w);
	}
	const lines = [
		'WEBVTT',
		'',
		'NOTE AI-generated speech (tiny-voca-de). Word times in <…> tags.',
		''
	];
	cues.forEach((words, n) => {
		const first = words[0];
		let text = '';
		let at = first.from;
		for (const w of words) {
			text +=
				t.text.slice(at, w.from) +
				(w === first ? '' : `<${stamp(w.start)}>`) +
				t.text.slice(w.from, w.to);
			at = w.to;
		}
		text += t.text.slice(at).match(/^[^\s\p{L}\p{N}|{]*/u)?.[0] ?? '';
		text = text
			.replace(/\s*\|\s*/g, ' ')
			.replace(/\s*\n\s*(\{[^}]*\}\s*)?/g, ' ')
			.trim();
		lines.push(String(n + 1), `${stamp(first.start)} --> ${stamp(words.at(-1)!.end)}`, text, '');
	});
	return lines.join('\n');
}

/** The word being spoken at time t (words in time order), kept a little into short pauses. */
export function wordAt(
	words: readonly { i: number; start: number; end: number }[],
	t: number,
	hold = 0.35
): number | null {
	let lo = 0;
	let hi = words.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (words[mid].start <= t) lo = mid + 1;
		else hi = mid;
	}
	const w = words[lo - 1];
	return w && t < w.end + hold ? w.i : null;
}
