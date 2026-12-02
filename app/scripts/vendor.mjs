// Copies the files the engine loads at runtime into static/ (not committed; run by predev/prebuild):
//   static/vendor/ort/     ONNX Runtime Web 1.31.1 (WebAssembly build, loaded at runtime, not bundled)
//   static/vendor/espeak/  eSpeak NG 1.0.2 (the build the model was trained on)
//   static/model/          tiny-voca-de.onnx, its metadata and phoneme table, from the tiny-voca-de clone
//                          (TINY_VOCA_DIR, default ../../tiny-voca-de), checked against ../../upstream.json
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(app, '..');
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- our own pin file, shape given below
const pin = /** @type {{repository: string, release: string, sha256: Record<string, string>}} */ (
	JSON.parse(readFileSync(join(root, 'upstream.json'), 'utf8'))
);
const upstream = resolve(process.env.TINY_VOCA_DIR ?? join(root, '..', 'tiny-voca-de'));
/** A pinned file of tiny-voca-de, after checking its SHA-256. @param {string} name */
const pinned = (name) => {
	const file = join(upstream, name);
	if (!existsSync(file))
		throw new Error(
			`missing ${file}: clone ${pin.repository} next to prayers/ (or set TINY_VOCA_DIR) and download release ${pin.release} into weights/`
		);
	const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
	if (sha !== pin.sha256[name])
		throw new Error(`${file} differs from the version pinned in upstream.json`);
	return file;
};
/** @param {string} from @param {string} to */
const copy = (from, to) => {
	if (!existsSync(from)) throw new Error(`missing ${from}`);
	const target = join(app, 'static', to);
	if (
		existsSync(target) &&
		statSync(target).mtimeMs >= statSync(from).mtimeMs &&
		statSync(target).size === statSync(from).size
	)
		return;
	mkdirSync(dirname(target), { recursive: true });
	copyFileSync(from, target);
	console.log(`  static/${to}`);
};

const ort = join(app, 'node_modules/onnxruntime-web/dist');
for (const f of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'])
	copy(join(ort, f), `vendor/ort/${f}`);
const espeak = join(app, 'node_modules/espeak-ng/dist');
for (const f of ['espeak-ng.js', 'espeak-ng.wasm']) copy(join(espeak, f), `vendor/espeak/${f}`);
for (const f of ['tiny-voca-de.onnx', 'tiny-voca-de.json'])
	copy(pinned(`weights/${f}`), `model/${f}`);
copy(pinned('src/tiny_voca/de_symbols.json'), 'model/de_symbols.json');
