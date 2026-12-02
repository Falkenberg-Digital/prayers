// Plays the recording piece by piece as the engine makes it, without gaps, and tells which moment of
// the recording is being heard (for highlighting the spoken word).

interface Segment {
	/** Audio clock time when the piece starts. */
	start: number;
	/** Where the piece starts in the recording (seconds). */
	at: number;
	duration: number;
}

export class StreamPlayer {
	private readonly context: AudioContext;
	private readonly segments: Segment[] = [];
	private next = 0;
	private last: AudioBufferSourceNode | null = null;
	private closed = false;

	constructor(private readonly rate: number) {
		this.context = new AudioContext({ sampleRate: rate });
	}

	/** Adds the next piece of the recording; `at` is its start in the recording (seconds). */
	add(audio: Float32Array, at: number): void {
		if (this.closed || !audio.length) return;
		const buffer = this.context.createBuffer(1, audio.length, this.rate);
		buffer.copyToChannel(audio as Float32Array<ArrayBuffer>, 0);
		const source = this.context.createBufferSource();
		source.buffer = buffer;
		source.connect(this.context.destination);
		this.next = Math.max(this.next, this.context.currentTime + 0.1);
		source.start(this.next);
		this.segments.push({ start: this.next, at, duration: buffer.duration });
		this.next += buffer.duration;
		this.last = source;
	}

	/** The moment of the recording being heard now (seconds), or -1 before the start. */
	time(): number {
		const now = this.context.currentTime - (this.context.outputLatency || 0);
		let segment: Segment | undefined;
		for (let k = this.segments.length - 1; k >= 0; k--)
			if (this.segments[k].start <= now) {
				segment = this.segments[k];
				break;
			}
		return segment ? segment.at + Math.min(now - segment.start, segment.duration) : -1;
	}

	/** Calls back when everything added so far has played. Call after the last add(). */
	whenEnded(callback: () => void): void {
		if (!this.last) return callback();
		this.last.onended = () => callback();
	}

	close(): void {
		if (this.closed) return;
		this.closed = true;
		void this.context.close();
	}
}
