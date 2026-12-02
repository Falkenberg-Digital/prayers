<!-- Links to every prayer; the current one is marked. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { PRAYERS } from '../content/prayers.ts';

	interface Props {
		current: string;
	}
	let { current }: Props = $props();
</script>

<nav aria-label="Prayers">
	{#each PRAYERS as prayer (prayer.id)}
		<a
			href={resolve('/gebet/[id]', { id: prayer.id })}
			aria-current={prayer.id === current ? 'page' : undefined}
		>
			{prayer.title}
		</a>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 12px;
	}
	a {
		padding: 8px 14px;
		border-radius: 8px;
		border: 1px solid var(--line);
		background: var(--bg);
		color: var(--ink);
		text-decoration: none;
	}
	a:hover {
		border-color: var(--accent);
	}
	a[aria-current='page'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
	}
</style>
