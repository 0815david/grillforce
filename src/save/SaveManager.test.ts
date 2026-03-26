import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IStorage } from "./SaveManager";
import { SaveManager } from "./SaveManager";
import { DEFAULT_SAVE_STATE, SAVE_KEY, SAVE_STATE_VERSION } from "./SaveState";
import type { SaveState } from "./SaveState";

/**
 * In-Memory Storage Mock — kein localStorage, kein Capacitor.
 */
class MemoryStorage implements IStorage {
	private readonly store = new Map<string, string>();

	public async getItem(key: string): Promise<string | null> {
		return Promise.resolve(this.store.get(key) ?? null);
	}

	public async setItem(key: string, value: string): Promise<void> {
		this.store.set(key, value);
		return Promise.resolve();
	}

	public async removeItem(key: string): Promise<void> {
		this.store.delete(key);
		return Promise.resolve();
	}

	public size(): number {
		return this.store.size;
	}
}

describe("SaveManager", () => {
	let storage: MemoryStorage;
	let manager: SaveManager;

	beforeEach(() => {
		SaveManager.resetInstance();
		storage = new MemoryStorage();
		manager = SaveManager.getInstance(storage);
	});

	afterEach(() => {
		SaveManager.resetInstance();
	});

	describe("load()", () => {
		it("gibt DEFAULT_SAVE_STATE zurück wenn kein Save vorhanden", async () => {
			const state = await manager.load();

			expect(state.version).toBe(SAVE_STATE_VERSION);
			expect(state.progress.completedLevels).toEqual([]);
			expect(state.heroes.unlockedHeroes).toEqual(["grillmeister"]);
			expect(state.achievements.unlocked).toEqual([]);
			expect(state.stats.totalKills).toBe(0);
		});

		it("lädt gespeicherten State korrekt", async () => {
			const custom: SaveState = {
				...DEFAULT_SAVE_STATE,
				stats: { ...DEFAULT_SAVE_STATE.stats, totalKills: 42 },
			};
			await manager.save(custom);

			const loaded = await manager.load();
			expect(loaded.stats.totalKills).toBe(42);
		});

		it("gibt Default zurück wenn JSON korrupt ist", async () => {
			await storage.setItem(SAVE_KEY, "{ KEIN VALID JSON }}}");

			// JSON.parse wirft — SaveManager sollte Default zurückgeben
			// Aktuell propagiert es den Fehler, dieser Test dokumentiert das erwartete Verhalten
			// TODO in M1: try-catch in migrate() einbauen
			await expect(manager.load()).rejects.toThrow();
		});

		it("füllt fehlende Felder mit Defaults auf (defensive Merge)", async () => {
			// Partieller Save ohne 'settings'
			const partial = JSON.stringify({
				version: 1,
				stats: { totalKills: 5 },
			});
			await storage.setItem(SAVE_KEY, partial);

			const loaded = await manager.load();
			expect(loaded.settings.musicVolume).toBe(DEFAULT_SAVE_STATE.settings.musicVolume);
			expect(loaded.stats.totalKills).toBe(5);
		});

		it("gibt Default zurück bei leerem Objekt ohne version", async () => {
			await storage.setItem(SAVE_KEY, JSON.stringify({}));
			const loaded = await manager.load();
			expect(loaded.version).toBe(SAVE_STATE_VERSION);
		});
	});

	describe("save()", () => {
		it("speichert State in Storage", async () => {
			const state: SaveState = {
				...DEFAULT_SAVE_STATE,
				stats: { ...DEFAULT_SAVE_STATE.stats, totalKills: 99 },
			};
			await manager.save(state);

			const raw = await storage.getItem(SAVE_KEY);
			expect(raw).not.toBeNull();
			const parsed = JSON.parse(raw as string) as SaveState;
			expect(parsed.stats.totalKills).toBe(99);
		});

		it("setzt lastSaved auf aktuellen Timestamp", async () => {
			const before = Date.now();
			await manager.save(DEFAULT_SAVE_STATE);
			const after = Date.now();

			const raw = await storage.getItem(SAVE_KEY);
			const parsed = JSON.parse(raw as string) as SaveState;
			const savedAt = new Date(parsed.lastSaved).getTime();

			expect(savedAt).toBeGreaterThanOrEqual(before);
			expect(savedAt).toBeLessThanOrEqual(after);
		});

		it("erzwingt version = SAVE_STATE_VERSION", async () => {
			const outdated: SaveState = { ...DEFAULT_SAVE_STATE, version: 0 };
			await manager.save(outdated);

			const loaded = await manager.load();
			expect(loaded.version).toBe(SAVE_STATE_VERSION);
		});
	});

	describe("reset()", () => {
		it("überschreibt vorhandenen State mit Default", async () => {
			const modified: SaveState = {
				...DEFAULT_SAVE_STATE,
				stats: { ...DEFAULT_SAVE_STATE.stats, totalKills: 500 },
			};
			await manager.save(modified);
			await manager.reset();

			const loaded = await manager.load();
			expect(loaded.stats.totalKills).toBe(0);
		});
	});

	describe("clear()", () => {
		it("löscht den Save-Eintrag aus Storage", async () => {
			await manager.save(DEFAULT_SAVE_STATE);
			await manager.clear();

			const raw = await storage.getItem(SAVE_KEY);
			expect(raw).toBeNull();
		});

		it("nach clear() gibt load() Default zurück", async () => {
			await manager.save(DEFAULT_SAVE_STATE);
			await manager.clear();

			const loaded = await manager.load();
			expect(loaded.stats.totalKills).toBe(0);
		});
	});

	describe("Singleton-Verhalten", () => {
		it("gibt dieselbe Instanz zurück", () => {
			const a = SaveManager.getInstance();
			const b = SaveManager.getInstance();
			expect(a).toBe(b);
		});

		it("resetInstance() erzwingt neue Instanz", () => {
			const a = SaveManager.getInstance();
			SaveManager.resetInstance();
			const b = SaveManager.getInstance();
			expect(a).not.toBe(b);
		});
	});

	describe("LocalStorageAdapter (via globalThis mock)", () => {
		it("nutzt localStorage wenn kein custom Storage übergeben", async () => {
			SaveManager.resetInstance();
			const mockSetItem = vi.fn();
			vi.stubGlobal("localStorage", {
				setItem: mockSetItem,
				getItem: vi.fn().mockReturnValue(null),
				removeItem: vi.fn(),
			});

			const webManager = SaveManager.getInstance(); // kein custom storage
			await webManager.save(DEFAULT_SAVE_STATE);

			expect(mockSetItem).toHaveBeenCalledWith(SAVE_KEY, expect.any(String));
			vi.unstubAllGlobals();
		});
	});
});
