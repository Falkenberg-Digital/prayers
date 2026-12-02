<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import LoadingStatus from '#lib/components/LoadingStatus.svelte';
	import { AppState, setApp } from '#lib/state/app.svelte.ts';
	import { LocalStore, MemoryStore } from '#lib/storage/store.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	/** The source of this site, linked from every page. */
	const repository = 'https://github.com/Falkenberg-Digital/prayers';

	const app = new AppState(
		typeof localStorage === 'undefined' ? new MemoryStore() : new LocalStore()
	);
	setApp(app);
	let restored = false;

	onMount(() => {
		void app.settings.restore().then(() => (restored = true));
		app.engine.start();
	});

	// Keep the voice settings for the next visit: an effect, because the store is outside Svelte.
	// Reading the snapshot subscribes to every setting; nothing is saved before the stored ones are read.
	$effect(() => {
		void app.settings.snapshot;
		if (restored) void app.settings.save();
	});

	beforeNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) app.playback.reset();
	});
</script>

<main>
	<header>
		<div class="title">
			<h1><a href={resolve('/')}>Gebete hören</a></h1>
			<a class="source" href={repository}>
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path
						fill="currentColor"
						d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
					/>
				</svg>
				Source on GitHub
			</a>
		</div>
		<p class="lede">
			German prayers read aloud by
			<a href="https://github.com/marselnenaj/tiny-voca-de">tiny-voca-de</a>, entirely in this
			browser tab. Nothing is sent anywhere.
		</p>
	</header>
	<LoadingStatus />
	{@render children()}
	<footer>
		<a href={resolve('/player')}>Play a downloaded WAV with its word timings</a> · The audio carries
		an inaudible mark that identifies it as AI-generated, and the WAV file says so in its metadata.
		Model: tiny-voca-de (Apache-2.0). Phonemes: eSpeak NG (GPL-3.0). Runs on ONNX Runtime Web.
		Source code:
		<a href={repository}>Falkenberg-Digital/prayers</a>.
	</footer>
</main>

<style>
	main {
		max-width: 760px;
		margin: 0 auto;
		padding: 32px 20px 48px;
	}
	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		margin: 0 0 4px;
	}
	h1 {
		font: 600 2rem/1.2 var(--serif);
		margin: 0;
	}
	.source {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--card);
		color: var(--ink);
		font-size: 0.85rem;
		text-decoration: none;
	}
	.source:hover {
		border-color: var(--accent);
		color: var(--accent);
	}
	h1 a {
		color: inherit;
		text-decoration: none;
	}
	.lede {
		color: var(--muted);
		margin: 0 0 20px;
	}
	footer {
		color: var(--muted);
		font-size: 0.8rem;
		margin-top: 24px;
	}
</style>
