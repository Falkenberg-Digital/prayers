// eSpeak NG in WebAssembly: npm espeak-ng 1.0.2, the build the model was trained on (keep this version).
// The same flags and batching as tools/espeak-de.mjs: pieces are joined by blank lines into one run.
import type { Espeak } from './text/frontend.ts';

const FLAGS = ['--phonout', 'out', '--sep=_', '-q', '-b', '1', '--ipa', '-v', 'de', '-f', 'in.txt'];

interface EmscriptenModule {
	FS: {
		writeFile(path: string, data: string): void;
		readFile(path: string, options: { encoding: 'utf8' }): string;
	};
}
type EspeakFactory = (options: {
	preRun: ((module: EmscriptenModule) => void)[];
	arguments: string[];
	instantiateWasm: (
		imports: WebAssembly.Imports,
		done: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void
	) => object;
	print: (text: string) => void;
	printErr: (text: string) => void;
}) => Promise<EmscriptenModule>;

export interface EspeakRunner extends Espeak {
	/** How many times eSpeak has run (for tests). */
	runs(): number;
}

// This build has no IPA for eSpeak's German phoneme UR (short u + r, as in "durch"); it prints "??".
const clean = (ipa: string) => ipa.trim().replaceAll('??', 'ʊɐ');
const hasLetters = (text: string) => /[\p{L}\p{N}]/u.test(text);

/** scriptUrl: URL of espeak-ng.js; wasm: the compiled espeak-ng.wasm (18 MB: compile it once). */
export async function createEspeak(
	scriptUrl: string,
	wasm: WebAssembly.Module
): Promise<EspeakRunner> {
	const imported = (await import(/* @vite-ignore */ scriptUrl)) as { default: EspeakFactory };
	const factory = imported.default;
	let runs = 0;
	const instantiateWasm = (
		imports: WebAssembly.Imports,
		done: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void
	) => {
		void WebAssembly.instantiate(wasm, imports).then((instance) => done(instance, wasm));
		return {};
	};

	async function run(text: string): Promise<string> {
		runs++;
		const module = await factory({
			preRun: [(m) => m.FS.writeFile('in.txt', text)],
			arguments: FLAGS,
			instantiateWasm,
			print: () => {},
			printErr: () => {}
		});
		try {
			return module.FS.readFile('out', { encoding: 'utf8' });
		} catch {
			return '';
		}
	}
	const one = async (text: string) => clean(await run(text.replace(/\n*$/, '\n')));

	async function many(pieces: string[]): Promise<string[]> {
		pieces = pieces.map((p) => p.replace(/^\n+|\n+$/g, ''));
		if (pieces.length > 1 && pieces.every((p) => p.trim() && !p.includes('\n'))) {
			const lines = (await run(pieces.join('\n\n') + '\n'))
				.split('\n')
				.map((l) => l.trim())
				.filter(Boolean);
			const lost = pieces.some((p, i) => !lines[i]?.trim() && hasLetters(p));
			if (lines.length === pieces.length && !lost) return lines.map(clean);
		}
		const out: string[] = [];
		for (const p of pieces) {
			let ipa = await one(p);
			if (!ipa && hasLetters(p)) ipa = await one(p); // the build sometimes returns nothing: retry once
			out.push(ipa);
		}
		return out;
	}
	many.runs = () => runs;
	return many;
}
