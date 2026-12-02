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
		<h1><a href={resolve('/')}>Gebete hören</a></h1>
		<p class="lede">
			German prayers read aloud by
			<a href="https://github.com/marselnenaj/tiny-voca-de">tiny-voca-de</a>, entirely in this
			browser tab. Nothing is sent anywhere.
		</p>
	</header>
	<LoadingStatus />
	{@render children()}
	<footer>
		<a href={resolve('/player')}>Play a downloaded WAV with its word timings</a> · The audio carries an
		inaudible mark that identifies it as AI-generated, and the WAV file says so in its metadata. Model:
		tiny-voca-de (Apache-2.0). Phonemes: eSpeak NG (GPL-3.0). Runs on ONNX Runtime Web.
	</footer>
</main>

<style>
	main {
		max-width: 760px;
		margin: 0 auto;
		padding: 32px 20px 48px;
	}
	h1 {
		font: 600 2rem/1.2 var(--serif);
		margin: 0 0 4px;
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
