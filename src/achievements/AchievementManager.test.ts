import { DEFAULT_SAVE_STATE } from "@/save/SaveState";
import type { SaveState } from "@/save/SaveState";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACHIEVEMENT_DEFINITIONS, AchievementManager } from "./AchievementManager";

function makeState(overrides?: Partial<SaveState>): SaveState {
	return {
		...structuredClone(DEFAULT_SAVE_STATE),
		...overrides,
	};
}

describe("AchievementManager", () => {
	let state: SaveState;
	let manager: AchievementManager;

	beforeEach(() => {
		state = makeState();
		manager = new AchievementManager(state);
	});

	describe("isUnlocked()", () => {
		it("gibt false zurück wenn Achievement nicht freigeschaltet", () => {
			expect(manager.isUnlocked("first-blood")).toBe(false);
		});

		it("gibt true zurück wenn Achievement freigeschaltet", () => {
			state.achievements.unlocked.push("first-blood");
			expect(manager.isUnlocked("first-blood")).toBe(true);
		});
	});

	describe("unlock()", () => {
		it("schaltet ein Achievement frei", () => {
			manager.unlock("first-blood");
			expect(manager.isUnlocked("first-blood")).toBe(true);
		});

		it("gibt true zurück wenn neu freigeschaltet", () => {
			expect(manager.unlock("first-blood")).toBe(true);
		});

		it("gibt false zurück wenn bereits freigeschaltet", () => {
			manager.unlock("first-blood");
			expect(manager.unlock("first-blood")).toBe(false);
		});

		it("ruft onUnlock-Callback auf", () => {
			const onUnlock = vi.fn();
			const m = new AchievementManager(makeState(), onUnlock);

			m.unlock("first-blood");

			expect(onUnlock).toHaveBeenCalledOnce();
			expect(onUnlock).toHaveBeenCalledWith("first-blood");
		});

		it("ruft onUnlock NICHT auf wenn bereits freigeschaltet", () => {
			const onUnlock = vi.fn();
			const m = new AchievementManager(makeState(), onUnlock);

			m.unlock("first-blood");
			m.unlock("first-blood");

			expect(onUnlock).toHaveBeenCalledOnce();
		});

		it("mutiert den internen State", () => {
			manager.unlock("first-blood");
			expect(manager.getState().achievements.unlocked).toContain("first-blood");
		});
	});

	describe("incrementProgress()", () => {
		it("inkrementiert Progress", () => {
			manager.incrementProgress("kill-counter-100", 10);
			expect(manager.getProgress("kill-counter-100")).toBe(10);
		});

		it("schaltet frei wenn targetProgress erreicht", () => {
			manager.incrementProgress("kill-counter-100", 100);
			expect(manager.isUnlocked("kill-counter-100")).toBe(true);
		});

		it("überschreitet targetProgress nicht", () => {
			manager.incrementProgress("kill-counter-100", 200);
			expect(manager.getProgress("kill-counter-100")).toBe(100);
		});

		it("ignoriert weitere Increments nach Unlock", () => {
			const onUnlock = vi.fn();
			const m = new AchievementManager(makeState(), onUnlock);

			m.incrementProgress("kill-counter-100", 100);
			m.incrementProgress("kill-counter-100", 50);

			expect(onUnlock).toHaveBeenCalledOnce();
		});

		it("tut nichts bei Achievement ohne targetProgress", () => {
			manager.incrementProgress("first-blood", 5);
			expect(manager.getProgress("first-blood")).toBe(0);
		});

		it("tut nichts bei unbekannter Achievement-ID", () => {
			// TypeScript verhindert das zur Compile-Zeit, aber defensive Runtime-Check
			// @ts-expect-error – absichtlich ungültige ID für Test
			expect(() => manager.incrementProgress("does-not-exist", 5)).not.toThrow();
		});
	});

	describe("getProgress()", () => {
		it("gibt 0 zurück wenn kein Progress gesetzt", () => {
			expect(manager.getProgress("kill-counter-100")).toBe(0);
		});

		it("gibt aktuellen Progress zurück", () => {
			manager.incrementProgress("kill-counter-100", 42);
			expect(manager.getProgress("kill-counter-100")).toBe(42);
		});
	});

	describe("getAll()", () => {
		it("gibt alle Achievement-Definitionen zurück", () => {
			expect(manager.getAll()).toHaveLength(ACHIEVEMENT_DEFINITIONS.length);
		});
	});

	describe("getUnlockedCount()", () => {
		it("gibt 0 zurück am Anfang", () => {
			expect(manager.getUnlockedCount()).toBe(0);
		});

		it("zählt korrekt", () => {
			manager.unlock("first-blood");
			manager.unlock("bbq-master");
			expect(manager.getUnlockedCount()).toBe(2);
		});
	});

	describe("getCompletionRatio()", () => {
		it("gibt 0 zurück am Anfang", () => {
			expect(manager.getCompletionRatio()).toBe(0);
		});

		it("gibt 1 zurück wenn alles freigeschaltet", () => {
			for (const def of ACHIEVEMENT_DEFINITIONS) {
				manager.unlock(def.id);
			}
			expect(manager.getCompletionRatio()).toBe(1);
		});

		it("berechnet Anteil korrekt", () => {
			manager.unlock("first-blood"); // 1 von N
			const ratio = manager.getCompletionRatio();
			expect(ratio).toBeCloseTo(1 / ACHIEVEMENT_DEFINITIONS.length);
		});
	});

	describe("setState()", () => {
		it("aktualisiert internen State", () => {
			const newState = makeState({
				achievements: {
					unlocked: ["first-blood"],
					progress: {},
				},
			});
			manager.setState(newState);
			expect(manager.isUnlocked("first-blood")).toBe(true);
		});
	});
});
