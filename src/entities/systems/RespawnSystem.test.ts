import { HERO_IDS } from "@/config/constants";
import { Entity } from "@/entities/Entity";
import type { IEventEmitter } from "@/entities/systems/IEventEmitter";
import { RESPAWN_EVENTS, RespawnSystem } from "@/entities/systems/RespawnSystem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function createEventEmitter(): IEventEmitter {
	const handlers = new Map<string, Array<(payload: unknown) => void>>();
	return {
		on(event: string, fn: (payload: unknown) => void) {
			const list = handlers.get(event) ?? [];
			list.push(fn);
			handlers.set(event, list);
			return this;
		},
		emit(event: string, payload?: unknown) {
			const list = handlers.get(event) ?? [];
			for (const fn of list) {
				fn(payload);
			}
			return true;
		},
		off() {
			return this;
		},
	};
}

describe("RespawnSystem", () => {
	let events: IEventEmitter;

	beforeEach(() => {
		Entity.resetIdCounter();
		events = createEventEmitter();
	});

	afterEach(() => {
		Entity.resetIdCounter();
	});

	it("startet mit Grillmeister wenn vorhanden", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE], 0, 0);
		expect(rs.getCurrentHeroId()).toBe(HERO_IDS.GRILLMEISTER);
	});

	it("wirft wenn keine Helden übergeben", () => {
		expect(() => new RespawnSystem(events, [], 0, 0)).toThrow();
	});

	it("onCurrentHeroDied() emittet HERO_DIED", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE], 100, 200);
		const spy = vi.fn();
		events.on(RESPAWN_EVENTS.HERO_DIED, spy);

		rs.onCurrentHeroDied();

		expect(spy).toHaveBeenCalledWith({ heroId: HERO_IDS.GRILLMEISTER });
	});

	it("onCurrentHeroDied() emittet HERO_SPAWNED mit neuem Helden", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE], 100, 200);
		const spawnedSpy = vi.fn();
		events.on(RESPAWN_EVENTS.HERO_SPAWNED, spawnedSpy);

		rs.onCurrentHeroDied();

		expect(spawnedSpy).toHaveBeenCalledOnce();
		const payload = spawnedSpy.mock.calls[0]?.[0] as {
			heroId: string;
			spawnX: number;
			spawnY: number;
		};
		expect(payload.heroId).toBe(HERO_IDS.SMOKEY_JOE);
		expect(payload.spawnX).toBe(100);
		expect(payload.spawnY).toBe(200);
	});

	it("emittet GAME_OVER wenn alle Leben aufgebraucht sind", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER], 0, 0, 3);
		const gameOverSpy = vi.fn();
		const spawnedSpy = vi.fn();
		events.on(RESPAWN_EVENTS.GAME_OVER, gameOverSpy);
		events.on(RESPAWN_EVENTS.HERO_SPAWNED, spawnedSpy);

		rs.onCurrentHeroDied(); // Leben: 2 → HERO_SPAWNED
		rs.onCurrentHeroDied(); // Leben: 1 → HERO_SPAWNED
		rs.onCurrentHeroDied(); // Leben: 0 → GAME_OVER

		expect(gameOverSpy).toHaveBeenCalledOnce();
		expect(spawnedSpy).toHaveBeenCalledTimes(2);
	});

	it("getRemainingCount() gibt verbleibende Leben zurück", () => {
		const rs = new RespawnSystem(
			events,
			[HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE, HERO_IDS.BBQ_BARONIN],
			0,
			0,
			3,
		);
		expect(rs.getRemainingCount()).toBe(3);
		rs.onCurrentHeroDied();
		expect(rs.getRemainingCount()).toBe(2);
	});

	it("addHero() fügt Held hinzu und erhöht nicht die Leben", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER], 0, 0, 5);
		rs.addHero(HERO_IDS.SMOKEY_JOE);
		expect(rs.getRemainingCount()).toBe(5); // Leben unverändert
	});

	it("addHero() fügt keinen Duplikat-Helden hinzu", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER], 0, 0, 5);
		rs.addHero(HERO_IDS.GRILLMEISTER);
		expect(rs.getRemainingCount()).toBe(5);
	});

	it("setSpawnPoint() aktualisiert den Spawn-Punkt", () => {
		const rs = new RespawnSystem(events, [HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE], 0, 0);
		rs.setSpawnPoint(300, 400);

		const spawnedSpy = vi.fn();
		events.on(RESPAWN_EVENTS.HERO_SPAWNED, spawnedSpy);
		rs.onCurrentHeroDied();

		const payload = spawnedSpy.mock.calls[0]?.[0] as { spawnX: number; spawnY: number };
		expect(payload.spawnX).toBe(300);
		expect(payload.spawnY).toBe(400);
	});
});
