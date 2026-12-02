// Reads a marked-up text aloud (the logic of tools/speak_fixed.py): phrases, pauses, breath removal and
// word timings. Independent of where the model runs: it gets a Synthesizer.
import { countWords, parseMarkup } from './markup.ts';
import { limitPeak, trimBreath } from './dsp.ts';
import { spokenWords, spread, type Span, type WordTime } from './timing.ts';
import type { Frontend } from './text/frontend.ts';
import { showPhonemes, type Phonemes } from './text/phonemes.ts';
import { finished, sentences, shorter } from './text/sentences.ts';

export interface VoiceSettings {
	voice: string;
	/** Speed factor; below 1 is slower. */
	speed: number;
	/** Pitch movement: 0 is flat, 1 as trained. */
	pitchRange: number;
	pitchShift: number;
	/** Seconds of silence at a | breath mark. */
	breakPause: number;
	/** Seconds of silence after a sentence. */
	sentencePause: number;
	/** Remove the exhale after each phrase. */
	trimBreath: boolean;
}

export const DEFAULT_SETTINGS: VoiceSettings = {
	voice: 'DE-F',
	speed: 0.8,
	pitchRange: 0.7,
	pitchShift: 0,
	breakPause: 0.3,
	sentencePause: 0.5,
	trimBreath: true
};

/** One call of the model. */
export interface Synthesizer {
	readonly rate: number;
	readonly hop: number;
	readonly maxTokens: number;
	readonly voices: readonly string[];
	synthesize(
		phonemes: Phonemes,
		options: { voice: string; speed: number; pitchShift: number; pitchRange: number }
	): Promise<{ audio: Float32Array; durations: number[] }>;
}

/** A piece of the recording, in order: a phrase or a pause. */
export interface Piece {
	audio: Float32Array;
	/** Where it starts in the recording, in seconds. */
	at: number;
	/** The words spoken in it (times in the recording). */
	words: WordTime[];
	/** Phrases done so far, and in all. */
	done: number;
	total: number;
}

export interface ReadResult {
	samples: number;
	words: WordTime[];
	/** The phonemes of every utterance, as text. */
	phonemes: string[];
}

export class Stopped extends Error {
	constructor() {
		super('stopped');
		this.name = 'Stopped';
	}
}

export class Reader {
	private readonly cache = new Map<string, Phonemes | null>();

	constructor(
		readonly frontend: Frontend,
		private readonly model: Synthesizer
	) {}

	/** Forget cached phonemes, after the word list changed. */
	clearCache(): void {
		this.cache.clear();
	}

	private async phonemize(texts: string[]): Promise<(Phonemes | null)[]> {
		const missing = [...new Set(texts.filter((t) => !this.cache.has(t)))];
		if (missing.length) {
			const found = await this.frontend.phonemizeMany(missing);
			found.forEach((p, i) => this.cache.set(missing[i], p));
		}
		return texts.map((t) => this.cache.get(t) ?? null);
	}

	/** One phrase: sentence by sentence; too long sentences are cut after commas, then between words. */
	private async speak(
		text: string,
		options: { voice: string; speed: number; pitchShift: number; pitchRange: number },
		phonemes: string[]
	): Promise<{ audio: Float32Array; spoken: Span[] }> {
		const limit = this.model.maxTokens - 12;
		const waves: Float32Array[] = [];
		const spoken: Span[] = [];
		let at = 0;
		const read = async (pieces: string[]): Promise<void> => {
			const found = await this.phonemize(pieces);
			for (let i = 0; i < pieces.length; i++) {
				const phones = found[i];
				if (!phones) continue;
				if (phones.ids.length <= limit) {
					const { audio, durations } = await this.model.synthesize(phones, options);
					for (const w of spokenWords(phones.symbols, durations, this.model.hop))
						spoken.push({ start: at + w.start, end: at + w.end });
					waves.push(audio);
					at += audio.length;
					phonemes.push(showPhonemes(phones));
					continue;
				}
				const parts = shorter(pieces[i]);
				if (!parts.length)
					throw new Error(`one word is too long to speak: ${pieces[i].slice(0, 40)}`);
				await read(parts);
			}
		};
		await read(sentences(finished(text)));
		const audio = new Float32Array(at);
		let offset = 0;
		for (const w of waves) {
			audio.set(w, offset);
			offset += w.length;
		}
		return { audio, spoken };
	}

	/** Reads the whole text; each piece is handed to onPiece as soon as it is made. */
	async read(
		markup: string,
		settings: VoiceSettings,
		onPiece: (piece: Piece) => void,
		signal?: AbortSignal
	): Promise<ReadResult> {
		if (!this.model.voices.includes(settings.voice))
			throw new Error(`unknown voice ${settings.voice}`);
		const rate = this.model.rate;
		const phrases = parseMarkup(markup);
		// All sentences in one eSpeak run, before the model starts.
		await this.phonemize(phrases.flatMap((p) => sentences(finished(p.text))));
		const words: WordTime[] = [];
		const phonemes: string[] = [];
		let samples = 0;
		let index = 0;
		let done = 0;
		const add = (audio: Float32Array, mine: WordTime[] = []) => {
			const at = samples / rate;
			// Count first: onPiece may transfer the audio to another thread, which empties it here.
			samples += audio.length;
			onPiece({ audio, at, words: mine, done, total: phrases.length });
		};
		const silence = (seconds: number) =>
			seconds > 0 && add(new Float32Array(Math.round(seconds * rate)));
		for (const phrase of phrases) {
			if (signal?.aborted) throw new Stopped();
			silence(phrase.before);
			const { audio, spoken } = await this.speak(
				phrase.text,
				{
					voice: settings.voice,
					speed: settings.speed * phrase.speed,
					pitchShift: settings.pitchShift,
					pitchRange: phrase.range ?? settings.pitchRange
				},
				phonemes
			);
			const n = countWords(phrase.text);
			const mine = spread(n, spoken).map((t, k) => ({
				i: index + k,
				start: (samples + t.start) / rate,
				end: (samples + t.end) / rate,
				phrase: done
			}));
			words.push(...mine);
			index += n;
			done++;
			add(limitPeak(settings.trimBreath ? trimBreath(audio, rate) : audio), mine);
			silence(phrase.after === 'breath' ? settings.breakPause : settings.sentencePause);
		}
		return { samples, words, phonemes };
	}
}
