// The app's state, created once in the root layout and handed to components through context.
import { createContext } from 'svelte';
import { LEXICON } from '../content/prayers.ts';
import type { Store } from '../storage/store.ts';
import { Engine } from './engine.svelte.ts';
import { Playback } from './playback.svelte.ts';
import { Settings } from './settings.svelte.ts';

export class AppState {
	readonly settings: Settings;
	readonly engine: Engine;
	readonly playback: Playback;
	/** Edited prayer texts during this visit, by prayer id. */
	drafts = $state<Record<string, string>>({});

	constructor(store: Store) {
		this.settings = new Settings(store);
		this.engine = new Engine(LEXICON);
		this.playback = new Playback(this.engine);
	}
}

export const [getApp, setApp] = createContext<AppState>();
