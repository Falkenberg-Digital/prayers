<!-- Plays a downloaded WAV with its word timings (.json) and underlines each word as it is spoken. -->
<script lang="ts">
	import ReadingView from '#lib/components/ReadingView.svelte';
	import { isTimings, wordAt, type Timings } from '#lib/engine/timing.ts';

	let timings = $state.raw<Timings | null>(null);
	let source = $state<string | null>(null);
	let message = $state('');
	let time = $state(0);
	let audio = $state<HTMLAudioElement>();

	const current = $derived(timings ? wordAt(timings.words, time) : null);

	async function open(files: File[]) {
		const wav = files.find((f) => /\.wav$/i.test(f.name) || f.type.startsWith('audio/'));
		const json = files.find((f) => /\.json$/i.test(f.name));
		if (!wav || !json) {
			message = 'Choose both the .wav and the .json file.';
			return;
		}
		let parsed: unknown;
		try {
			parsed = JSON.parse(await json.text());
		} catch {
			parsed = null;
		}
		if (!isTimings(parsed)) {
			message = `${json.name} is not a word timings file.`;
			return;
		}
		if (source) URL.revokeObjectURL(source);
		source = URL.createObjectURL(wav);
		timings = parsed;
		message =
			`${parsed.words.length} words` +
			(parsed.audio && parsed.audio !== wav.name ? ` (made for ${parsed.audio})` : '');
	}

	function jump(index: number) {
		const word = timings?.words.find((w) => w.i === index);
		if (!word || !audio) return;
		audio.currentTime = word.start;
		void audio.play();
	}

	// The audio element's timeupdate fires only about 4 times a second; follow it every frame while playing.
	function follow(element: HTMLAudioElement) {
		let frame = 0;
		const tick = () => {
			time = element.currentTime;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}
</script>

<svelte:head>
	<title>Read along · Gebete hören</title>
</svelte:head>

<svelte:document
	ondragover={(e: DragEvent) => e.preventDefault()}
	ondrop={(e: DragEvent) => {
		e.preventDefault();
		void open([...(e.dataTransfer?.files ?? [])]);
	}}
/>

<section class="card">
	<h2>Read along</h2>
	<p class="hint">
		Plays a recording from this app and underlines each word as it is spoken. Choose the WAV and its
		word timings (.json) together, or drop them here. Click a word to jump to it.
	</p>
	<p>
		<label>
			Files <input
				type="file"
				accept=".wav,.json,audio/wav,application/json"
				multiple
				onchange={(e) => void open([...(e.currentTarget.files ?? [])])}
			/>
		</label>
		<span class="hint" aria-live="polite">{message}</span>
	</p>
	{#if source && timings}
		<audio controls src={source} bind:this={audio} {@attach follow}></audio>
		<ReadingView markup={timings.text} {current} onword={jump} height="60vh" />
	{/if}
</section>

<style>
	h2 {
		margin: 0;
		font: 600 1.3rem/1.3 var(--serif);
	}
	audio {
		width: 100%;
		margin: 4px 0 12px;
	}
</style>
