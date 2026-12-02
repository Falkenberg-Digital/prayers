<script lang="ts">
	import { resolve } from '$app/paths';
	import { PRAYERS } from '#lib/content/prayers.ts';
	import { markupWords } from '#lib/engine/markup.ts';

	const firstLine = (text: string) =>
		markupWords(text)
			.slice(0, 7)
			.map((w) => w.word)
			.join(' ') + ' …';
</script>

<svelte:head>
	<title>Gebete hören · tiny-voca-de</title>
</svelte:head>

<ul>
	{#each PRAYERS as prayer (prayer.id)}
		<li>
			<a class="card" href={resolve('/gebet/[id]', { id: prayer.id })}>
				<strong>{prayer.title}</strong>
				<span>{prayer.own ? 'Write and hear your own text' : firstLine(prayer.text)}</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 12px;
	}
	a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		height: 100%;
		margin: 0;
		color: inherit;
		text-decoration: none;
	}
	a:hover {
		border-color: var(--accent);
	}
	strong {
		font: 600 1.15rem/1.3 var(--serif);
	}
	span {
		color: var(--muted);
		font: 0.95rem/1.4 var(--serif);
	}
</style>
