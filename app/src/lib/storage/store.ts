// Persistence behind one interface, so the browser store can later be replaced by the PHP/MariaDB API
// (docs/decisions/0006-storage-interface.md) without touching state or components.

/** Checks a stored value; returns it typed, or undefined when it does not fit. */
export type Validate<T> = (value: unknown) => T | undefined;

export interface Store {
	get<T>(key: string, validate: Validate<T>): Promise<T | undefined>;
	set(key: string, value: unknown): Promise<void>;
}

/** Keeps values in the browser's localStorage, as JSON under a common prefix. */
export class LocalStore implements Store {
	constructor(private readonly prefix = 'gebete:') {}

	get<T>(key: string, validate: Validate<T>): Promise<T | undefined> {
		try {
			const raw = localStorage.getItem(this.prefix + key);
			return Promise.resolve(raw === null ? undefined : validate(JSON.parse(raw)));
		} catch {
			return Promise.resolve(undefined);
		}
	}

	set(key: string, value: unknown): Promise<void> {
		try {
			localStorage.setItem(this.prefix + key, JSON.stringify(value));
		} catch {
			// storage full or blocked (private mode): settings just are not kept
		}
		return Promise.resolve();
	}
}

/** For tests and server rendering: keeps nothing between page loads. */
export class MemoryStore implements Store {
	private readonly values = new Map<string, string>();

	get<T>(key: string, validate: Validate<T>): Promise<T | undefined> {
		const raw = this.values.get(key);
		return Promise.resolve(raw === undefined ? undefined : validate(JSON.parse(raw)));
	}

	set(key: string, value: unknown): Promise<void> {
		this.values.set(key, JSON.stringify(value));
		return Promise.resolve();
	}
}
