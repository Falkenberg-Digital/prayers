// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** Versioned folders of the runtime files below the site root (scripts/runtime-files.mjs). */
	const __RUNTIME_FOLDERS__: { model: string; ort: string; espeak: string };

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
