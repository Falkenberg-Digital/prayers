<!-- The pronunciation word list, editable for this visit (the file in content/ is the lasting version). -->
<script lang="ts">
	import { getApp } from '../state/app.svelte.ts';

	const { engine } = getApp();
</script>

<details class="card">
	<summary>Pronunciation word list</summary>
	<p class="hint">
		Words eSpeak gets wrong, with their sounds. Put <code>ˈ</code> after the stressed vowel. Copy sounds
		from the phonemes below.
	</p>
	<textarea class="mono" spellcheck="false" rows="12" bind:value={engine.lexicon}></textarea>
	<div class="row">
		<button
			disabled={!engine.ready || engine.lexicon === engine.lexiconApplied}
			onclick={() => engine.applyLexicon()}
		>
			Apply word list
		</button>
		<span class="hint">{engine.lexiconMessage ?? ''}</span>
	</div>
</details>

<style>
	summary {
		cursor: pointer;
		font-weight: 600;
	}
	.mono {
		font: 0.85rem/1.5 var(--mono);
		margin-top: 12px;
	}
	.row {
		display: flex;
		gap: 8px;
		align-items: baseline;
		margin-top: 8px;
	}
</style>
