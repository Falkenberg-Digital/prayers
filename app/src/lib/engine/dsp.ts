// Audio helpers: joining, peak limiting, removing the breath after a phrase, WAV files.

export const PEAK = 0.99;

export function concat(waves: readonly Float32Array[]): Float32Array {
	const out = new Float32Array(waves.reduce((n, w) => n + w.length, 0));
	let at = 0;
	for (const w of waves) {
		out.set(w, at);
		at += w.length;
	}
	return out;
}

/** Scales the wave down (in place) when it peaks above `peak`, so it can be saved as 16-bit audio. */
export function limitPeak(wave: Float32Array, peak = PEAK): Float32Array {
	let loudest = 0;
	for (const x of wave) loudest = Math.max(loudest, Math.abs(x));
	if (loudest > peak) for (let i = 0; i < wave.length; i++) wave[i] *= peak / loudest;
	return wave;
}

/**
 * Removes the exhale the model adds after a phrase (trim_breath in tools/speak_fixed.py). Per 10 ms
 * frame: loudness relative to the loudest frame, and noisiness (zero-crossing rate). If only quiet
 * (< 6 %) noise follows the last voiced frame, the phrase ends on a voiced sound and that noise is
 * breath: fade out there. Otherwise the noise is a final consonant and only the part under 1.5 % is
 * faded. Returns a copy of the same length.
 */
export function trimBreath(wave: Float32Array, rate: number, fade = 0.02): Float32Array {
	const frame = Math.floor(0.01 * rate);
	const count = Math.floor(wave.length / frame);
	if (count < 3) return wave;
	const rms = new Float64Array(count);
	const zcr = new Float64Array(count);
	let max = 0;
	for (let f = 0; f < count; f++) {
		let energy = 0;
		let crossings = 0;
		for (let i = f * frame; i < (f + 1) * frame; i++) {
			energy += wave[i] * wave[i];
			if (i > f * frame) crossings += Math.abs(Math.sign(wave[i]) - Math.sign(wave[i - 1])) / 2;
		}
		rms[f] = Math.sqrt(energy / frame);
		zcr[f] = crossings / (frame - 1);
		max = Math.max(max, rms[f]);
	}
	max = Math.max(max, 1e-9);
	for (let f = 0; f < count; f++) rms[f] /= max;
	let end = -1;
	let lastVoiced = -1;
	for (let f = 0; f < count; f++) {
		if (rms[f] > 0.015) end = f + 1;
		if (zcr[f] < 0.08 && rms[f] > 0.05) lastVoiced = f + 1;
	}
	if (end < 0) return wave;
	if (lastVoiced > 0 && lastVoiced < end) {
		let quiet = true;
		for (let f = lastVoiced; f < end; f++)
			if (rms[f] >= 0.06) {
				quiet = false;
				break;
			}
		if (quiet) end = lastVoiced;
	}
	end *= frame;
	const steps = Math.min(Math.floor(fade * rate), wave.length - end);
	const out = wave.slice();
	for (let i = 0; i < steps; i++) out[end + i] *= steps > 1 ? 1 - i / (steps - 1) : 0;
	out.fill(0, end + steps);
	return out;
}

/** 16-bit PCM WAV with an "AI-generated speech" comment (LIST/INFO/ICMT). */
export function wavFile(wave: Float32Array, rate: number): Blob {
	const comment = new TextEncoder().encode('AI-generated speech (tiny-voca-de)\0');
	const padded = comment.length + (comment.length % 2);
	const listSize = 4 + 8 + padded;
	const dataSize = wave.length * 2;
	const buffer = new ArrayBuffer(44 + 8 + listSize + dataSize);
	const v = new DataView(buffer);
	const tag = (at: number, s: string) =>
		[...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
	tag(0, 'RIFF');
	v.setUint32(4, buffer.byteLength - 8, true);
	tag(8, 'WAVE');
	tag(12, 'fmt ');
	v.setUint32(16, 16, true);
	v.setUint16(20, 1, true);
	v.setUint16(22, 1, true);
	v.setUint32(24, rate, true);
	v.setUint32(28, rate * 2, true);
	v.setUint16(32, 2, true);
	v.setUint16(34, 16, true);
	let at = 36;
	tag(at, 'LIST');
	v.setUint32(at + 4, listSize, true);
	tag(at + 8, 'INFO');
	tag(at + 12, 'ICMT');
	v.setUint32(at + 16, comment.length, true);
	new Uint8Array(buffer, at + 20, comment.length).set(comment);
	at += 8 + listSize;
	tag(at, 'data');
	v.setUint32(at + 4, dataSize, true);
	at += 8;
	for (let i = 0; i < wave.length; i++)
		v.setInt16(at + 2 * i, Math.max(-1, Math.min(1, wave[i])) * 0x7fff, true);
	return new Blob([buffer], { type: 'audio/wav' });
}
