<script lang="ts">
	import PrayerNav from '#lib/components/PrayerNav.svelte';
	import PrayerReader from '#lib/components/PrayerReader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.prayer.title} · Gebete hören</title>
</svelte:head>

<PrayerNav current={data.prayer.id} />
<PrayerReader prayer={data.prayer} />
