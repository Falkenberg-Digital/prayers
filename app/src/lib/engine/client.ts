// The page side of the engine worker: typed calls instead of messages.
import type { EngineFiles, FromWorker, ToWorker } from './protocol.ts';
import type { Piece, ReadResult, VoiceSettings } from './reader.ts';

export interface EngineInfo {
	voices: string[];
	rate: number;
	lexiconSize: number;
}

export interface Reading {
	/** Resolves when the whole text is made; rejects with name 'Stopped' after stop(). */
	result: Promise<ReadResult>;
	stop(): void;
}

type Pending = {
	onPiece?: (piece: Piece) => void;
	resolve: (value: never) => void;
	reject: (error: Error) => void;
};

export class EngineClient {
	private readonly worker: Worker;
	private next = 1;
	private readonly pending = new Map<number, Pending>();
	private loading: { resolve: (info: EngineInfo) => void; reject: (error: Error) => void } | null =
		null;
	onProgress: ((loaded: number, total: number) => void) | null = null;

	constructor(worker: Worker) {
		this.worker = worker;
		this.worker.onmessage = (event: MessageEvent<FromWorker>) => this.receive(event.data);
		this.worker.onerror = (event) =>
			this.fail(new Error(event.message || 'the engine stopped working'));
	}

	private post(message: ToWorker) {
		this.worker.postMessage(message);
	}

	load(files: EngineFiles, lexicon: string): Promise<EngineInfo> {
		return new Promise((resolve, reject) => {
			this.loading = { resolve, reject };
			this.post({ type: 'load', files, lexicon });
		});
	}

	read(markup: string, settings: VoiceSettings, onPiece: (piece: Piece) => void): Reading {
		const id = this.next++;
		const result = new Promise<ReadResult>((resolve, reject) => {
			this.pending.set(id, { onPiece, resolve, reject });
		});
		this.post({ type: 'read', id, markup, settings: { ...settings } });
		return { result, stop: () => this.post({ type: 'stop', id }) };
	}

	/** Replaces the pronunciation word list; resolves with the number of words. */
	setLexicon(text: string): Promise<number> {
		const id = this.next++;
		return new Promise<number>((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
			this.post({ type: 'lexicon', id, text });
		});
	}

	terminate(): void {
		this.worker.terminate();
		this.fail(new Error('the engine was closed'));
	}

	private fail(error: Error) {
		this.loading?.reject(error);
		this.loading = null;
		for (const p of this.pending.values()) p.reject(error);
		this.pending.clear();
	}

	private settle(id: number, settle: (p: Pending) => void) {
		const p = this.pending.get(id);
		if (!p) return;
		this.pending.delete(id);
		settle(p);
	}

	private receive(message: FromWorker) {
		switch (message.type) {
			case 'progress':
				this.onProgress?.(message.loaded, message.total);
				break;
			case 'ready':
				this.loading?.resolve({
					voices: message.voices,
					rate: message.rate,
					lexiconSize: message.lexiconSize
				});
				this.loading = null;
				break;
			case 'load-failed':
				this.loading?.reject(new Error(message.message));
				this.loading = null;
				break;
			case 'piece':
				this.pending.get(message.id)?.onPiece?.(message.piece);
				break;
			case 'done':
				this.settle(message.id, (p) => (p.resolve as (r: ReadResult) => void)(message.result));
				break;
			case 'stopped':
				this.settle(message.id, (p) =>
					p.reject(Object.assign(new Error('stopped'), { name: 'Stopped' }))
				);
				break;
			case 'failed':
			case 'lexicon-failed':
				this.settle(message.id, (p) => p.reject(new Error(message.message)));
				break;
			case 'lexicon-set':
				this.settle(message.id, (p) => (p.resolve as (n: number) => void)(message.size));
				break;
		}
	}
}
