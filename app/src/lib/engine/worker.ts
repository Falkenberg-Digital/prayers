// The engine in a Web Worker: eSpeak, the text front end and the model run here, so making speech
// never blocks the page. Talks to EngineClient (client.ts) with the messages in protocol.ts.
import type * as Ort from 'onnxruntime-web/wasm';
import { createEspeak } from './espeak.ts';
import { OnnxSynthesizer } from './model.ts';
import type { FromWorker, ToWorker } from './protocol.ts';
import { Reader, Stopped } from './reader.ts';
import { Frontend } from './text/frontend.ts';
import { LexiconError, parseLexicon } from './text/lexicon.ts';
import { Inventory, type ModelMeta, type SymbolTable } from './text/phonemes.ts';

interface WorkerScope {
	postMessage(message: FromWorker, transfer?: Transferable[]): void;
	onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
}
const scope = self as unknown as WorkerScope;
const send = (message: FromWorker, transfer: Transferable[] = []) =>
	scope.postMessage(message, transfer);

let reader: Reader | null = null;
let inventory: Inventory | null = null;
let current: { id: number; abort: AbortController } | null = null;

async function download(urls: string[]): Promise<Uint8Array[]> {
	const loaded = urls.map(() => 0);
	const totals = urls.map(() => 0);
	const report = () =>
		send({
			type: 'progress',
			loaded: loaded.reduce((a, b) => a + b, 0),
			total: totals.reduce((a, b) => a + b, 0)
		});
	return Promise.all(
		urls.map(async (url, k) => {
			const response = await fetch(url);
			if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
			totals[k] = Number(response.headers.get('Content-Length')) || 0;
			const chunks: Uint8Array[] = [];
			for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
				chunks.push(chunk);
				loaded[k] += chunk.length;
				report();
			}
			const out = new Uint8Array(loaded[k]);
			let at = 0;
			for (const c of chunks) {
				out.set(c, at);
				at += c.length;
			}
			return out;
		})
	);
}

async function load(message: Extract<ToWorker, { type: 'load' }>): Promise<void> {
	const { files } = message;
	const json = async <T>(url: string) => {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url}: ${response.status}`);
		return (await response.json()) as T;
	};
	const [meta, symbols, [model, espeakBytes]] = await Promise.all([
		json<ModelMeta>(files.modelMeta),
		json<SymbolTable>(files.symbols),
		download([files.model, files.espeakWasm])
	]);
	// ONNX Runtime is loaded from its own files at runtime, not bundled by Vite (like eSpeak).
	// One thread: the model is small (a 21 s prayer takes about 0.6 s), and ONNX Runtime's threads do
	// not start inside a worker. So the site needs no cross-origin isolation headers either.
	const ort = (await import(/* @vite-ignore */ files.ort)) as typeof Ort;
	ort.env.wasm.wasmPaths = files.ort.replace(/[^/]*$/, '');
	ort.env.wasm.numThreads = 1;
	const [synthesizer, wasm] = await Promise.all([
		OnnxSynthesizer.create(ort, model, meta),
		WebAssembly.compile(espeakBytes as Uint8Array<ArrayBuffer>)
	]);
	const espeak = await createEspeak(files.espeakScript, wasm);
	inventory = new Inventory(meta, symbols);
	const frontend = new Frontend(inventory, espeak, parseLexicon(message.lexicon, inventory.phones));
	reader = new Reader(frontend, synthesizer);
	send({
		type: 'ready',
		voices: [...synthesizer.voices],
		rate: synthesizer.rate,
		lexiconSize: frontend.lexiconSize
	});
}

async function read(message: Extract<ToWorker, { type: 'read' }>): Promise<void> {
	const { id } = message;
	if (!reader) return send({ type: 'failed', id, message: 'the voice is not loaded yet' });
	current?.abort.abort();
	const mine = { id, abort: new AbortController() };
	current = mine;
	try {
		const result = await reader.read(
			message.markup,
			message.settings,
			(piece) => send({ type: 'piece', id, piece }, [piece.audio.buffer]),
			mine.abort.signal
		);
		send({ type: 'done', id, result });
	} catch (error) {
		if (error instanceof Stopped) send({ type: 'stopped', id });
		else
			send({ type: 'failed', id, message: error instanceof Error ? error.message : String(error) });
	} finally {
		if (current === mine) current = null;
	}
}

function setLexicon(message: Extract<ToWorker, { type: 'lexicon' }>): void {
	const { id } = message;
	if (!reader || !inventory)
		return send({ type: 'lexicon-failed', id, message: 'the voice is not loaded yet' });
	try {
		const lexicon = parseLexicon(message.text, inventory.phones);
		reader.frontend.setLexicon(lexicon);
		reader.clearCache();
		send({ type: 'lexicon-set', id, size: lexicon.size });
	} catch (error) {
		const text = error instanceof LexiconError ? error.message : String(error);
		send({ type: 'lexicon-failed', id, message: text });
	}
}

scope.onmessage = ({ data }) => {
	switch (data.type) {
		case 'load':
			load(data).catch((error: unknown) =>
				send({
					type: 'load-failed',
					message: error instanceof Error ? error.message : String(error)
				})
			);
			break;
		case 'read':
			void read(data);
			break;
		case 'stop':
			if (current?.id === data.id) current.abort.abort();
			break;
		case 'lexicon':
			setLexicon(data);
			break;
	}
};
