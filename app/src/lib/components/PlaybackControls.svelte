<!-- Read aloud / Stop, progress while the recording is made, and the downloads of the last recording. -->
<script lang="ts">
	import { getApp } from '../state/app.svelte.ts';

	interface Props {
		/** Starts reading; called from the click, so the browser lets audio play. */
		onplay: () => void;
	}
	let { onplay }: Props = $props();

	const { engine, playback } = getApp();

	const clock = (s: number) =>
		`${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
	const status = $derived.by(() => {
		const r = playback.recording;
		if (playback.phase === 'failed') return `Could not read this: ${playback.error}`;
		if (playback.phase === 'stopped') return 'Stopped.';
		if (r) return `${clock(r.wave.length / r.rate)} of speech, made in ${r.took.toFixed(1)} s`;
		if (playback.busy) return `Made ${clock(playback.madeSeconds)} of speech…`;
		return '';
	});

	function save(blob: Blob | null, extension: string) {
		if (!blob || !playback.recording) return;
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `${playback.recording.name}.${extension}`;
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
</script>

<div class="row">
	<button class="primary" disabled={!engine.ready || playback.busy} onclick={onplay}>
		Read aloud
	</button>
	<button disabled={!playback.busy} onclick={() => playback.stop()}>Stop</button>
	<button disabled={!playback.recording} onclick={() => save(playback.wav(), 'wav')}>
		Download WAV
	</button>
	<button
		disabled={!playback.recording}
		title="When each word is spoken, for highlighting (open it on the player page)"
		onclick={() => save(playback.timingsJson(), 'json')}
	>
		Word timings
	</button>
	<button
		disabled={!playback.recording}
		title="Subtitles with a time for every word"
		onclick={() => save(playback.vtt(), 'vtt')}
	>
		Subtitles (VTT)
	</button>
	<span class={['status', { error: playback.phase === 'failed' }]} aria-live="polite">
		{status}
	</span>
</div>
{#if playback.busy && !playback.recording}
	<div class="bar"><div style:width="{playback.made * 100}%"></div></div>
{/if}

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
	}
	.status {
		color: var(--muted);
		font-size: 0.9rem;
		margin-left: 6px;
	}
	.error {
		color: var(--error);
	}
	.bar {
		height: 4px;
		background: var(--line);
		border-radius: 2px;
		overflow: hidden;
		margin-top: 12px;
	}
	.bar div {
		height: 100%;
		background: var(--accent);
		opacity: 0.6;
		transition: width 0.2s;
	}
</style>
