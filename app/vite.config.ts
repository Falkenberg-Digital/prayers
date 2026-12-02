import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { runtimeFolders } from './scripts/runtime-files.mjs';

// Where the site is served from: '' for the domain root (the webspace), '/prayers' for GitHub Pages.
// Set by BASE_PATH at build time; must start with '/' and not end with it.
const base = process.env.BASE_PATH ?? '';
if (base !== '' && !/^\/.*[^/]$/.test(base))
	throw new Error(`BASE_PATH must look like /prayers, not ${JSON.stringify(base)}`);

export default defineConfig({
	worker: { format: 'es' },
	// Versioned folders of the runtime files (scripts/runtime-files.mjs), declared in src/app.d.ts.
	define: { __RUNTIME_FOLDERS__: JSON.stringify(runtimeFolders) },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			paths: { base: base as '' | `/${string}` },
			adapter: adapter({ precompress: false, strict: true })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
