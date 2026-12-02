// Messages between the page and the engine worker. See docs/specs/engine-worker.md.
import type { Piece, ReadResult, VoiceSettings } from './reader.ts';

/** Where the worker finds its files (absolute URLs). */
export interface EngineFiles {
	model: string;
	modelMeta: string;
	symbols: string;
	espeakScript: string;
	espeakWasm: string;
	/** ort.wasm.min.mjs; its WebAssembly files sit next to it. */
	ort: string;
}

export type ToWorker =
	| { type: 'load'; files: EngineFiles; lexicon: string }
	| { type: 'read'; id: number; markup: string; settings: VoiceSettings }
	| { type: 'stop'; id: number }
	| { type: 'lexicon'; id: number; text: string };

export type FromWorker =
	| { type: 'progress'; loaded: number; total: number }
	| { type: 'ready'; voices: string[]; rate: number; lexiconSize: number }
	| { type: 'load-failed'; message: string }
	| { type: 'piece'; id: number; piece: Piece }
	| { type: 'done'; id: number; result: ReadResult }
	| { type: 'stopped'; id: number }
	| { type: 'failed'; id: number; message: string }
	| { type: 'lexicon-set'; id: number; size: number }
	| { type: 'lexicon-failed'; id: number; message: string };
