<!-- Progress while the voice loads the first time, and what went wrong if it could not. -->
<script lang="ts">
	import { getApp } from '../state/app.svelte.ts';

	const { engine } = getApp();
	const mb = (bytes: number) => (bytes / 1e6).toFixed(0);
</script>

{#if engine.status === 'loading' || engine.status === 'idle'}
	<section class="status" aria-live="polite">
		<div class="bar">
			<div style:width="{engine.total ? (100 * engine.loaded) / engine.total : 0}%"></div>
		</div>
		{#if engine.total}
			Loading the voice: {mb(engine.loaded)} of {mb(engine.total)} MB (once)…
		{:else}
			Loading the voice (about 38 MB, once)…
		{/if}
	</section>
{:else if engine.status === 'failed'}
	<section class="status error" role="alert">The voice could not be loaded: {engine.error}</section>
{/if}

<style>
	.status {
		margin-bottom: 14px;
		color: var(--muted);
		font-size: 0.9rem;
	}
	.error {
		color: var(--error);
	}
	.bar {
		height: 4px;
		background: var(--line);
		border-radius: 2px;
		overflow: hidden;
		margin-bottom: 6px;
	}
	.bar div {
		height: 100%;
		background: var(--accent);
		transition: width 0.2s;
	}
</style>
