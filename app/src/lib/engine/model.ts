// The tiny-voca-de ONNX model on ONNX Runtime Web (WebAssembly).
// Inputs: tokens, stress (int64 [1, T]), voice (int64 [1]), speed, pitch_shift, pitch_range (float32 [1]).
// Outputs: audio (float32 [1, N], 24 kHz) and durations (int64 [1, T], frames of `hop` samples per token).
// The model writes an inaudible AI-generated watermark into the audio itself.
import type * as Ort from 'onnxruntime-web/wasm';
import type { Synthesizer } from './reader.ts';
import type { ModelMeta, Phonemes } from './text/phonemes.ts';

type OrtModule = typeof Ort;

export class OnnxSynthesizer implements Synthesizer {
	readonly rate: number;
	readonly hop: number;
	readonly maxTokens: number;
	readonly voices: readonly string[];

	constructor(
		private readonly ort: OrtModule,
		private readonly session: Ort.InferenceSession,
		meta: ModelMeta
	) {
		this.rate = meta.sample_rate;
		this.hop = meta.hop;
		this.maxTokens = meta.max_tokens;
		this.voices = meta.voices;
	}

	static async create(
		ort: OrtModule,
		model: Uint8Array,
		meta: ModelMeta
	): Promise<OnnxSynthesizer> {
		const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
		return new OnnxSynthesizer(ort, session, meta);
	}

	async synthesize(
		phonemes: Phonemes,
		options: { voice: string; speed: number; pitchShift: number; pitchRange: number }
	): Promise<{ audio: Float32Array; durations: number[] }> {
		const { Tensor } = this.ort;
		const n = phonemes.ids.length;
		const long = (values: number[]) => BigInt64Array.from(values, (v) => BigInt(v));
		const out = await this.session.run(
			{
				tokens: new Tensor('int64', long(phonemes.ids), [1, n]),
				stress: new Tensor('int64', long(phonemes.stress), [1, n]),
				voice: new Tensor('int64', long([this.voices.indexOf(options.voice)]), [1]),
				speed: new Tensor('float32', Float32Array.of(options.speed), [1]),
				pitch_shift: new Tensor('float32', Float32Array.of(options.pitchShift), [1]),
				pitch_range: new Tensor('float32', Float32Array.of(options.pitchRange), [1])
			},
			['audio', 'durations']
		);
		const audio = out.audio.data as Float32Array;
		if (!audio.every(Number.isFinite)) throw new Error('the model produced non-finite audio');
		return { audio, durations: Array.from(out.durations.data as BigInt64Array, Number) };
	}
}
