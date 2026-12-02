// The TypeScript front end must give exactly the phonemes of the Python one, which the model was
// trained on. Fixtures: ../tools/python-reference.py (run it after changing the word list or prayers).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import lexiconText from '../content/lexicon.txt?raw';
import { createEspeak } from './espeak.ts';
import pythonJson from './fixtures/python.json';
import texts from './fixtures/texts.json';
import { Frontend } from './text/frontend.ts';
import { parseLexicon } from './text/lexicon.ts';
import { Inventory, type ModelMeta, type SymbolTable } from './text/phonemes.ts';

type Reference = Record<'plain' | 'lexicon', ([string[], number[]] | null)[]>;
const python = pythonJson as unknown as Reference;
// The model files as scripts/vendor.mjs copied and checked them (npm test runs it first).
const model = new URL(`../../../static/${__RUNTIME_FOLDERS__.model}/`, import.meta.url);
const read = <T>(path: string) => JSON.parse(readFileSync(new URL(path, model), 'utf8')) as T;

let frontend: Frontend;

beforeAll(async () => {
	const script = createRequire(import.meta.url).resolve('espeak-ng/dist/espeak-ng.js');
	const wasm = await WebAssembly.compile(readFileSync(script.replace(/\.js$/, '.wasm')));
	const espeak = await createEspeak(pathToFileURL(script).href, wasm);
	const inventory = new Inventory(
		read<ModelMeta>('tiny-voca-de.json'),
		read<SymbolTable>('de_symbols.json')
	);
	frontend = new Frontend(inventory, espeak, parseLexicon(lexiconText, inventory.phones));
}, 60_000);

describe.each(['plain', 'lexicon'] as const)('phonemes (%s) match Python', (kind) => {
	it(`all ${texts.length} texts`, async () => {
		const ours = await frontend.phonemizeMany(texts, { useLexicon: kind === 'lexicon' });
		const differ = ours
			.map((p, i) => ({
				text: texts[i],
				ours: p ? [p.symbols, p.stress] : null,
				python: python[kind][i]
			}))
			.filter((d) => JSON.stringify(d.ours) !== JSON.stringify(d.python));
		expect(differ.slice(0, 3)).toEqual([]);
	}, 60_000);
});
