// Reading a text aloud: asks the engine for the recording, plays it as it comes, follows the spoken
// word, and keeps the finished recording for download.
import { StreamPlayer } from '../audio/stream-player.ts';
import { concat, limitPeak, wavFile } from '../engine/dsp.ts';
import type { Reading } from '../engine/client.ts';
import type { VoiceSettings } from '../engine/reader.ts';
import { toTimings, toVtt, wordAt, type Timings, type WordTime } from '../engine/timing.ts';
import type { Engine } from './engine.svelte.ts';

export type Phase = 'idle' | 'playing' | 'stopped' | 'finished' | 'failed';

export interface Recording {
	wave: Float32Array;
	rate: number;
	name: string;
	timings: Timings;
	phonemes: string[];
	/** Seconds it took to make. */
	took: number;
}

export class Playback {
	phase = $state<Phase>('idle');
	/** The text being read (shown read-only while it plays). */
	markup = $state('');
	/** Share of phrases made, 0..1, and seconds of speech made. */
	made = $state(0);
	madeSeconds = $state(0);
	/** Index of the written word being spoken (see markupWords), or null. */
	current = $state<number | null>(null);
	error = $state<string | null>(null);
	recording = $state.raw<Recording | null>(null);

	private player: StreamPlayer | null = null;
	private reading: Reading | null = null;
	private frame = 0;

	constructor(private readonly engine: Engine) {}

	get busy(): boolean {
		return this.phase === 'playing';
	}

	/** Must be called from a click (browsers only start audio after one). */
	async play(markup: string, settings: VoiceSettings, name: string): Promise<void> {
		const client = this.engine.client;
		const rate = this.engine.info?.rate;
		if (!client || !rate) return;
		this.stop();
		const player = new StreamPlayer(rate);
		const words: WordTime[] = [];
		const pieces: Float32Array[] = [];
		this.player = player;
		this.markup = markup;
		this.phase = 'playing';
		this.made = this.madeSeconds = 0;
		this.error = null;
		this.recording = null;
		const t0 = performance.now();
		const reading = client.read(markup, settings, (piece) => {
			if (this.player !== player) return;
			player.add(piece.audio, piece.at);
			pieces.push(piece.audio);
			words.push(...piece.words);
			this.made = piece.total ? piece.done / piece.total : 1;
			this.madeSeconds = piece.at + piece.audio.length / rate;
		});
		this.reading = reading;
		this.follow(player, words);
		try {
			const result = await reading.result;
			if (this.player !== player) return;
			const wave = limitPeak(concat(pieces));
			this.recording = {
				wave,
				rate,
				name,
				timings: toTimings(markup, result.words, wave.length / rate, `${name}.wav`),
				phonemes: result.phonemes,
				took: (performance.now() - t0) / 1000
			};
			player.whenEnded(() => {
				if (this.player === player) this.end('finished');
			});
		} catch (error) {
			if (this.player !== player) return;
			if ((error as Error).name === 'Stopped') return this.end('stopped');
			this.error = (error as Error).message;
			this.end('failed');
		}
	}

	stop(): void {
		if (this.phase === 'playing') this.end('stopped');
	}

	/** Stops and forgets the last recording (when another text is opened). */
	reset(): void {
		this.stop();
		this.recording = null;
		this.error = null;
		this.phase = 'idle';
	}

	private end(phase: Phase) {
		this.reading?.stop();
		this.reading = null;
		this.player?.close();
		this.player = null;
		cancelAnimationFrame(this.frame);
		this.current = null;
		this.phase = phase;
	}

	private follow(player: StreamPlayer, words: WordTime[]) {
		const tick = () => {
			if (this.player !== player) return;
			this.current = wordAt(words, player.time());
			this.frame = requestAnimationFrame(tick);
		};
		this.frame = requestAnimationFrame(tick);
	}

	wav(): Blob | null {
		return this.recording && wavFile(this.recording.wave, this.recording.rate);
	}

	timingsJson(): Blob | null {
		return (
			this.recording &&
			new Blob([JSON.stringify(this.recording.timings, null, 1)], { type: 'application/json' })
		);
	}

	vtt(): Blob | null {
		return this.recording && new Blob([toVtt(this.recording.timings)], { type: 'text/vtt' });
	}
}
