<!--
	One prayer: its text (editable; read-only with the spoken word underlined while it plays), the voice
	settings, playback and downloads, the word list and the phonemes of the last recording.
-->
<script lang="ts">
	import type { Prayer } from '../content/prayers.ts';
	import { getApp } from '../state/app.svelte.ts';
	import LexiconEditor from './LexiconEditor.svelte';
	import PlaybackControls from './PlaybackControls.svelte';
	import ReadingView from './ReadingView.svelte';
	import VoiceControls from './VoiceControls.svelte';

	interface Props {
		prayer: Prayer;
	}
	let { prayer }: Props = $props();

	const app = getApp();
	const { playback, settings } = app;

	const text = $derived(app.drafts[prayer.id] ?? prayer.text);
	let editorHeight = $state(0);

	function play() {
		void playback.play(text, settings.snapshot, `${prayer.id}-${settings.voice}`);
	}
</script>

<section class="card">
	{#if playback.busy}
		<ReadingView markup={playback.markup} current={playback.current} height="{editorHeight}px" />
	{:else}
		<label class="sr-only" for="text">Text of {prayer.title}</label>
		<textarea
			id="text"
			spellcheck="false"
			rows="9"
			value={text}
			bind:offsetHeight={editorHeight}
			oninput={(e) => (app.drafts[prayer.id] = e.currentTarget.value)}></textarea>
	{/if}
	<p class="hint">
		<code>|</code> takes a breath ·
		<code>{'{pause=0.7 speed=0.95 range=0.4}'}</code> at the start of a line sets a pause before it,
		its speed and its melody.
		{#if app.drafts[prayer.id] !== undefined && app.drafts[prayer.id] !== prayer.text}
			<button class="link" onclick={() => delete app.drafts[prayer.id]}>
				Restore the original text
			</button>
		{/if}
	</p>
</section>

<section class="card">
	<VoiceControls />
	<PlaybackControls onplay={play} />
</section>

<LexiconEditor />

<details class="card">
	<summary>Phonemes of the last recording</summary>
	<pre>{playback.recording?.phonemes.join('\n') ?? ''}</pre>
</details>

<style>
	summary {
		cursor: pointer;
		font-weight: 600;
	}
	pre {
		font: 0.85rem/1.5 var(--mono);
		white-space: pre-wrap;
		margin: 12px 0 0;
		max-height: 320px;
		overflow: auto;
		color: var(--muted);
	}
	.link {
		border: 0;
		padding: 0;
		background: none;
		color: var(--accent);
		text-decoration: underline;
		font-size: inherit;
	}
</style>
