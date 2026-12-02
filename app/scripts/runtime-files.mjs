// Where the files the engine loads at runtime are served from. Every folder name carries a version, so a
// new model or runtime gets new URLs and browsers never mix a cached old file with new code (see
// static/.htaccess, which caches these folders for a year). Used by scripts/vendor.mjs and vite.config.ts.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const app = join(dirname(fileURLToPath(import.meta.url)), '..');
export const root = join(app, '..');

/** @param {string} file @returns {unknown} */
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
/** @param {string} name */
const installed = (name) =>
	/** @type {{version: string}} */ (json(join(app, 'node_modules', name, 'package.json'))).version;

export const pin =
	/** @type {{repository: string, release: string, sha256: Record<string, string>}} */ (
		json(join(root, 'upstream.json'))
	);

/** Folders below static/ (and URL paths below the site root), without trailing slash. */
export const runtimeFolders = {
	model: `model/${pin.release}`,
	ort: `vendor/ort/${installed('onnxruntime-web')}`,
	espeak: `vendor/espeak/${installed('espeak-ng')}`
};
