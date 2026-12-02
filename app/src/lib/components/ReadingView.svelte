<!--
	The text for reading along: {…} settings and | breath marks are hidden and the word being spoken is
	underlined. The box scrolls to keep that word in its middle third.
-->
<script lang="ts">
	import { readingPieces } from '../engine/markup.ts';

	interface Props {
		markup: string;
		/** Index of the word being spoken (see markupWords), or null. */
		current: number | null;
		/** Called with a word's index when it is clicked; words are not clickable without it. */
		onword?: (index: number) => void;
		/** CSS height of the box. */
		height?: string;
	}

	let { markup, current, onword, height = 'auto' }: Props = $props();

	const pieces = $derived(readingPieces(markup));

	function follow(box: HTMLElement) {
		if (current === null) return;
		const word = box.querySelector<HTMLElement>(`[data-word="${current}"]`);
		if (!word) return;
		const top = word.offsetTop - box.scrollTop;
		if (top < box.clientHeight / 3 || top > (2 * box.clientHeight) / 3)
			box.scrollTo({ top: word.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
	}
</script>

<!-- No whitespace between the pieces: the box keeps all whitespace (pre-wrap), so it would show. -->
<!-- prettier-ignore -->
<div class="reading" style:height {@attach follow}>{#each pieces as piece, k (k)}{#if !('word' in piece)}{piece.text}{:else if onword}<button type="button" class={['word', { now: piece.index === current }]} data-word={piece.index} onclick={() => onword(piece.index)}>{piece.word}</button>{:else}<span class={['word', { now: piece.index === current }]} data-word={piece.index}>{piece.word}</span>{/if}{/each}</div>

<style>
	.reading {
		position: relative;
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--bg);
		overflow: auto;
		white-space: pre-wrap;
		min-height: 8em;
		font: 1.05rem/1.6 var(--serif);
	}
	.word {
		border-radius: 3px;
		transition: background-color 0.15s;
	}
	.now {
		text-decoration: underline 2px var(--accent);
		text-underline-offset: 4px;
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	button.word {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
	}
	button.word:hover {
		text-decoration: underline 1px var(--line);
	}
	button.word.now {
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
</style>
