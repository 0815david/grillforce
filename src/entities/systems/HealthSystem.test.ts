import { Entity } from "@/entities/Entity";
import { EntityManager } from "@/entities/EntityManager";
import { COMPONENT_TYPES, createHealthComponent } from "@/entities/components/index";
import { HEALTH_EVENTS, HealthSystem } from "@/entities/systems/HealthSystem";
import type { IEventEmitter } from "@/entities/systems/IEventEmitter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Minimaler EventEmitter-Stub — kein Phaser nötig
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

describe("HealthSystem", () => {
	let em: EntityManager;
	let events: IEventEmitter;
	let hs: HealthSystem;

	beforeEach(() => {
		Entity.resetIdCounter();
		em = new EntityManager();
		events = createEventEmitter();
		hs = new HealthSystem(em, events);
	});

	afterEach(() => {
		Entity.resetIdCounter();
	});

	it("applyDamage() reduziert HP", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyDamage(e.id, 30);

		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.hp).toBe(70);
	});

	it("applyDamage() emittet DAMAGED-Event", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		const spy = vi.fn();
		events.on(HEALTH_EVENTS.DAMAGED, spy);

		hs.applyDamage(e.id, 25);

		expect(spy).toHaveBeenCalledOnce();
		expect(spy).toHaveBeenCalledWith({ entityId: e.id, damage: 25, remainingHp: 75 });
	});

	it("applyDamage() emittet DIED-Event wenn HP auf 0 fällt", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(50));

		const spy = vi.fn();
		events.on(HEALTH_EVENTS.DIED, spy);

		hs.applyDamage(e.id, 50);

		expect(spy).toHaveBeenCalledOnce();
		expect(spy).toHaveBeenCalledWith({ entityId: e.id });
	});

	it("applyDamage() verhindert Überschaden (HP >= 0)", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(10));

		hs.applyDamage(e.id, 9999);

		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.hp).toBe(0);
	});

	it("applyDamage() setzt invincible=true nach Treffer", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyDamage(e.id, 10);

		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.invincible).toBe(true);
	});

	it("applyDamage() ignoriert invincible Entity", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyDamage(e.id, 10); // setzt invincible
		const result = hs.applyDamage(e.id, 10); // sollte geblockt werden

		expect(result).toBe(false);
		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.hp).toBe(90);
	});

	it("update() reduziert invincibilityFrames und setzt invincible=false wenn abgelaufen", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyDamage(e.id, 10, 200); // 200ms Invincibility

		// 100ms delta — noch invincible
		hs.update(100);
		const health1 = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health1?.invincible).toBe(true);

		// weitere 100ms — jetzt abgelaufen
		hs.update(100);
		const health2 = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health2?.invincible).toBe(false);
	});

	it("applyHeal() erhöht HP bis maxHp", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyDamage(e.id, 50, 0); // Schaden ohne Invincibility-Lock
		// invincible ist jetzt true, aber heal ignoriert invincible
		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		if (health !== undefined) {
			health.invincible = false; // manuell zurücksetzen für Test
		}

		hs.applyHeal(e.id, 30);

		expect(health?.hp).toBe(80);
	});

	it("applyHeal() überschreitet maxHp nicht", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(100));

		hs.applyHeal(e.id, 999);

		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.hp).toBe(100);
	});

	it("isDead() gibt true zurück wenn HP = 0", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(10));
		hs.applyDamage(e.id, 10);
		expect(hs.isDead(e.id)).toBe(true);
	});

	it("isDead() gibt false zurück für nicht-existierende Entity", () => {
		expect(hs.isDead(999)).toBe(false);
	});

	it("applyDamage() gibt false zurück wenn Entity nicht existiert", () => {
		expect(hs.applyDamage(999, 10)).toBe(false);
	});
});
