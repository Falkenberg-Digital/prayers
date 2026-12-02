// Copies the files the engine loads at runtime into static/ (not committed; run by predev, prebuild and
// pretest), into folders named by version (scripts/runtime-files.mjs), and removes older versions:
//   static/vendor/ort/<version>/     ONNX Runtime Web (WebAssembly build, loaded at runtime, not bundled)
//   static/vendor/espeak/<version>/  eSpeak NG (the build the model was trained on)
//   static/model/<release>/          tiny-voca-de.onnx, its metadata and phoneme table, from the tiny-voca-de
//                                    clone (TINY_VOCA_DIR, default ../../tiny-voca-de), checked against
//                                    ../../upstream.json
import { createHash } from 'node:crypto';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { app, pin, root, runtimeFolders } from './runtime-files.mjs';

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

/** Removes everything in static/<parent> but the current version folder. @param {string} folder */
const keepOnly = (folder) => {
	const parent = join(app, 'static', dirname(folder));
	if (!existsSync(parent)) return;
	for (const entry of readdirSync(parent))
		if (entry !== folder.split('/').pop()) {
			rmSync(join(parent, entry), { recursive: true });
			console.log(`  removed static/${dirname(folder)}/${entry}`);
		}
};

const { model, ort, espeak } = runtimeFolders;
for (const folder of [model, ort, espeak]) keepOnly(folder);
const ortDist = join(app, 'node_modules/onnxruntime-web/dist');
for (const f of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'])
	copy(join(ortDist, f), `${ort}/${f}`);
const espeakDist = join(app, 'node_modules/espeak-ng/dist');
for (const f of ['espeak-ng.js', 'espeak-ng.wasm']) copy(join(espeakDist, f), `${espeak}/${f}`);
for (const f of ['tiny-voca-de.onnx', 'tiny-voca-de.json'])
	copy(pinned(`weights/${f}`), `${model}/${f}`);
copy(pinned('src/tiny_voca/de_symbols.json'), `${model}/de_symbols.json`);
