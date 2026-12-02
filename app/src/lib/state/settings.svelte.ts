// The voice settings the user picked; kept in the store between visits.
import { DEFAULT_SETTINGS, type VoiceSettings } from '../engine/reader.ts';
import type { Store } from '../storage/store.ts';

const KEY = 'settings';

/** Limits of each setting, for the sliders and to check stored values. */
export const LIMITS = {
	speed: { min: 0.6, max: 1.2, step: 0.05 },
	pitchRange: { min: 0, max: 1.2, step: 0.05 },
	breakPause: { min: 0, max: 1, step: 0.05 },
	sentencePause: { min: 0, max: 1.5, step: 0.05 }
} as const;

function validate(value: unknown): Partial<VoiceSettings> | undefined {
	if (!value || typeof value !== 'object') return undefined;
	const v = value as Record<string, unknown>;
	const out: Partial<VoiceSettings> = {};
	if (v.voice === 'DE-F' || v.voice === 'DE-M') out.voice = v.voice;
	for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
		const n = v[key];
		if (typeof n === 'number' && n >= LIMITS[key].min && n <= LIMITS[key].max) out[key] = n;
	}
	if (typeof v.trimBreath === 'boolean') out.trimBreath = v.trimBreath;
	return out;
}

export class Settings implements VoiceSettings {
	voice = $state(DEFAULT_SETTINGS.voice);
	speed = $state(DEFAULT_SETTINGS.speed);
	pitchRange = $state(DEFAULT_SETTINGS.pitchRange);
	pitchShift = $state(DEFAULT_SETTINGS.pitchShift);
	breakPause = $state(DEFAULT_SETTINGS.breakPause);
	sentencePause = $state(DEFAULT_SETTINGS.sentencePause);
	trimBreath = $state(DEFAULT_SETTINGS.trimBreath);

	constructor(private readonly store: Store) {}

	/** A plain copy, to send to the engine or save. */
	get snapshot(): VoiceSettings {
		return {
			voice: this.voice,
			speed: this.speed,
			pitchRange: this.pitchRange,
			pitchShift: this.pitchShift,
			breakPause: this.breakPause,
			sentencePause: this.sentencePause,
			trimBreath: this.trimBreath
		};
	}

	async restore(): Promise<void> {
		Object.assign(this, (await this.store.get(KEY, validate)) ?? {});
	}

	save(): Promise<void> {
		return this.store.set(KEY, this.snapshot);
	}

	reset(): void {
		Object.assign(this, DEFAULT_SETTINGS);
	}
}
