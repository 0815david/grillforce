import { DEFAULT_SAVE_STATE, SAVE_KEY, SAVE_STATE_VERSION } from "./SaveState";
import type { SaveState } from "./SaveState";

/**
 * Storage-Interface — ermöglicht Mocking in Tests und
 * einfachen Austausch zwischen localStorage und Capacitor Preferences.
 */
export interface IStorage {
	getItem(key: string): Promise<string | null>;
	setItem(key: string, value: string): Promise<void>;
	removeItem(key: string): Promise<void>;
}

/**
 * localStorage-Adapter (Web)
 */
export class LocalStorageAdapter implements IStorage {
	public async getItem(key: string): Promise<string | null> {
		return Promise.resolve(localStorage.getItem(key));
	}

	public async setItem(key: string, value: string): Promise<void> {
		localStorage.setItem(key, value);
		return Promise.resolve();
	}

	public async removeItem(key: string): Promise<void> {
		localStorage.removeItem(key);
		return Promise.resolve();
	}
}

/**
 * SaveManager — Singleton, Platform-agnostisch.
 *
 * Im Web: LocalStorageAdapter
 * Auf Android: CapacitorPreferencesAdapter (wird in M1 ergänzt)
 *
 * Tausche den Storage via SaveManager.getInstance(customStorage) aus —
 * das ermöglicht sauberes Mocking in Unit Tests.
 */
export class SaveManager {
	private static instance: SaveManager | null = null;
	private readonly storage: IStorage;

	private constructor(storage: IStorage) {
		this.storage = storage;
	}

	public static getInstance(storage?: IStorage): SaveManager {
		if (SaveManager.instance === null) {
			const defaultStorage = new LocalStorageAdapter();
			SaveManager.instance = new SaveManager(storage ?? defaultStorage);
		}
		return SaveManager.instance;
	}

	/**
	 * Nur für Tests — setzt die Singleton-Instanz zurück.
	 */
	public static resetInstance(): void {
		SaveManager.instance = null;
	}

	public async save(state: SaveState): Promise<void> {
		const payload: SaveState = {
			...state,
			lastSaved: new Date().toISOString(),
			version: SAVE_STATE_VERSION,
		};
		await this.storage.setItem(SAVE_KEY, JSON.stringify(payload));
	}

	public async load(): Promise<SaveState> {
		const json = await this.storage.getItem(SAVE_KEY);
		if (json === null) {
			return structuredClone(DEFAULT_SAVE_STATE);
		}

		const parsed: unknown = JSON.parse(json);
		return this.migrate(parsed);
	}

	public async reset(): Promise<void> {
		await this.save(structuredClone(DEFAULT_SAVE_STATE));
	}

	public async clear(): Promise<void> {
		await this.storage.removeItem(SAVE_KEY);
	}

	/**
	 * Migration — wenn sich das Schema ändert, hier upgraden.
	 * Jede Version bekommt einen eigenen Case.
	 */
	private migrate(raw: unknown): SaveState {
		// Basis-Validierung
		if (typeof raw !== "object" || raw === null) {
			return structuredClone(DEFAULT_SAVE_STATE);
		}

		const data = raw as Partial<SaveState>;

		// Version fehlt oder zu alt — Default zurückgeben
		if (typeof data.version !== "number") {
			return structuredClone(DEFAULT_SAVE_STATE);
		}

		// Aktuell keine Migrationen nötig (v1 → v1)
		// Zukünftig: if (data.version === 1) { /* upgrade to v2 */ }

		// Fehlende Felder mit Defaults auffüllen (defensive Merge)
		return {
			...DEFAULT_SAVE_STATE,
			...data,
			progress: { ...DEFAULT_SAVE_STATE.progress, ...data.progress },
			heroes: { ...DEFAULT_SAVE_STATE.heroes, ...data.heroes },
			achievements: { ...DEFAULT_SAVE_STATE.achievements, ...data.achievements },
			stats: { ...DEFAULT_SAVE_STATE.stats, ...data.stats },
			settings: { ...DEFAULT_SAVE_STATE.settings, ...data.settings },
			version: SAVE_STATE_VERSION,
		};
	}
}
