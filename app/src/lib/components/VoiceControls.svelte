<!-- Voice, speed, melody and pauses. Changes are saved for the next visit by the root layout. -->
<script lang="ts">
	import { getApp } from '../state/app.svelte.ts';
	import { LIMITS } from '../state/settings.svelte.ts';

	const { settings } = getApp();
	const sliders = [
		{ key: 'speed', label: 'Speed', unit: '×' },
		{ key: 'pitchRange', label: 'Melody', unit: '' },
		{ key: 'breakPause', label: 'Breath pause', unit: ' s' },
		{ key: 'sentencePause', label: 'Sentence pause', unit: ' s' }
	] as const;
</script>

<fieldset class="voices">
	<legend>Voice</legend>
	<label><input type="radio" bind:group={settings.voice} value="DE-F" /> Female</label>
	<label><input type="radio" bind:group={settings.voice} value="DE-M" /> Male</label>
</fieldset>

<div class="sliders">
	{#each sliders as slider (slider.key)}
		<label>
			<span>{slider.label} <output>{settings[slider.key]}{slider.unit}</output></span>
			<input type="range" {...LIMITS[slider.key]} bind:value={settings[slider.key]} />
		</label>
	{/each}
</div>

<label class="check">
	<input type="checkbox" bind:checked={settings.trimBreath} /> Remove the breath at the end of each phrase
</label>

<style>
	fieldset {
		border: 0;
		padding: 0;
		margin: 0 0 12px;
		display: flex;
		gap: 16px;
		align-items: center;
	}
	legend {
		float: left;
		font-weight: 600;
		margin-right: 8px;
	}
	.sliders {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 12px 20px;
		margin-bottom: 12px;
	}
	.sliders label {
		display: flex;
		flex-direction: column;
		font-size: 0.9rem;
	}
	output {
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	input[type='range'] {
		accent-color: var(--accent);
		width: 100%;
	}
	.check {
		display: block;
		font-size: 0.9rem;
		margin-bottom: 14px;
	}
</style>
