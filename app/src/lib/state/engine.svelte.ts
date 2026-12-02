// Loads the engine (model, eSpeak) in its worker once per visit, and holds the word list.
import { asset } from '$app/paths';
import { EngineClient, type EngineInfo } from '../engine/client.ts';
import type { EngineFiles } from '../engine/protocol.ts';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'failed';

// The runtime files sit in versioned folders that scripts/vendor.mjs fills, so their paths are built here
// and cannot be checked against the static/ file list that types asset().
const absolute = (path: string) =>
	new URL(asset(path as Parameters<typeof asset>[0]), location.href).href;

export class Engine {
	status = $state<EngineStatus>('idle');
	/** Bytes loaded and in all, while loading. */
	loaded = $state(0);
	total = $state(0);
	error = $state<string | null>(null);
	info = $state.raw<EngineInfo | null>(null);
	/** The word list as edited in the page, and whether that version is in use. */
	lexicon = $state('');
	lexiconApplied = $state('');
	lexiconMessage = $state<string | null>(null);
	client: EngineClient | null = null;

	constructor(lexicon: string) {
		this.lexicon = this.lexiconApplied = lexicon;
	}

	get ready(): boolean {
		return this.status === 'ready';
	}

	/** Starts loading (about 38 MB the first time; the browser caches it). */
	start(): void {
		if (this.status === 'loading' || this.status === 'ready') return;
		this.status = 'loading';
		this.error = null;
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a constant URL for Vite to bundle the worker, not state
		const worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
		const client = new EngineClient(worker);
		client.onProgress = (loaded, total) => {
			this.loaded = loaded;
			this.total = total;
		};
		const { model, espeak, ort } = __RUNTIME_FOLDERS__;
		const files: EngineFiles = {
			model: absolute(`${model}/tiny-voca-de.onnx`),
			modelMeta: absolute(`${model}/tiny-voca-de.json`),
			symbols: absolute(`${model}/de_symbols.json`),
			espeakScript: absolute(`${espeak}/espeak-ng.js`),
			espeakWasm: absolute(`${espeak}/espeak-ng.wasm`),
			ort: absolute(`${ort}/ort.wasm.min.mjs`)
		};
		client.load(files, this.lexiconApplied).then(
			(info) => {
				this.client = client;
				this.info = info;
				this.status = 'ready';
				this.lexiconMessage = `${info.lexiconSize} words in use`;
			},
			(error: Error) => {
				client.terminate();
				this.status = 'failed';
				this.error = error.message;
			}
		);
	}

	async applyLexicon(): Promise<void> {
		if (!this.client) return;
		const text = this.lexicon;
		try {
			const size = await this.client.setLexicon(text);
			this.lexiconApplied = text;
			this.lexiconMessage = `${size} words in use`;
		} catch (error) {
			this.lexiconMessage = (error as Error).message;
		}
	}
}
