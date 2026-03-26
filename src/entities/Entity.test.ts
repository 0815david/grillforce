import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Entity } from "./Entity";
import {
	COMPONENT_TYPES,
	createHealthComponent,
	createMovementComponent,
	createWeaponComponent,
} from "./components/index";

describe("Entity", () => {
	beforeEach(() => {
		Entity.resetIdCounter();
	});

	afterEach(() => {
		Entity.resetIdCounter();
	});

	describe("IDs", () => {
		it("vergibt aufsteigende IDs", () => {
			const a = new Entity();
			const b = new Entity();
			const c = new Entity();
			expect(b.id).toBe(a.id + 1);
			expect(c.id).toBe(a.id + 2);
		});

		it("startet nach resetIdCounter() bei 0", () => {
			new Entity();
			new Entity();
			Entity.resetIdCounter();
			const fresh = new Entity();
			expect(fresh.id).toBe(0);
		});
	});

	describe("addComponent() / getComponent()", () => {
		it("fügt Komponente hinzu und gibt sie zurück", () => {
			const entity = new Entity();
			const health = createHealthComponent(100);
			entity.addComponent(health);

			const retrieved = entity.getComponent<typeof health>(COMPONENT_TYPES.HEALTH);
			expect(retrieved).toBeDefined();
			expect(retrieved?.hp).toBe(100);
		});

		it("gibt undefined zurück wenn Komponente nicht vorhanden", () => {
			const entity = new Entity();
			expect(entity.getComponent(COMPONENT_TYPES.HEALTH)).toBeUndefined();
		});

		it("überschreibt vorhandene Komponente desselben Typs", () => {
			const entity = new Entity();
			entity.addComponent(createHealthComponent(100));
			entity.addComponent(createHealthComponent(200));

			const health = entity.getComponent<ReturnType<typeof createHealthComponent>>(
				COMPONENT_TYPES.HEALTH,
			);
			expect(health?.maxHp).toBe(200);
		});

		it("erlaubt Method-Chaining", () => {
			const entity = new Entity();
			const result = entity
				.addComponent(createHealthComponent(100))
				.addComponent(createWeaponComponent(25, 2));

			expect(result).toBe(entity);
			expect(entity.hasComponent(COMPONENT_TYPES.HEALTH)).toBe(true);
			expect(entity.hasComponent(COMPONENT_TYPES.WEAPON)).toBe(true);
		});
	});

	describe("hasComponent()", () => {
		it("gibt false zurück wenn nicht vorhanden", () => {
			const entity = new Entity();
			expect(entity.hasComponent(COMPONENT_TYPES.HEALTH)).toBe(false);
		});

		it("gibt true zurück nach addComponent", () => {
			const entity = new Entity();
			entity.addComponent(createHealthComponent(50));
			expect(entity.hasComponent(COMPONENT_TYPES.HEALTH)).toBe(true);
		});
	});

	describe("removeComponent()", () => {
		it("entfernt eine Komponente", () => {
			const entity = new Entity();
			entity.addComponent(createHealthComponent(100));
			entity.removeComponent(COMPONENT_TYPES.HEALTH);
			expect(entity.hasComponent(COMPONENT_TYPES.HEALTH)).toBe(false);
		});

		it("gibt true zurück wenn erfolgreich entfernt", () => {
			const entity = new Entity();
			entity.addComponent(createHealthComponent(100));
			expect(entity.removeComponent(COMPONENT_TYPES.HEALTH)).toBe(true);
		});

		it("gibt false zurück wenn nicht vorhanden", () => {
			const entity = new Entity();
			expect(entity.removeComponent(COMPONENT_TYPES.HEALTH)).toBe(false);
		});

		it("entfernt nur die angegebene Komponente", () => {
			const entity = new Entity();
			entity.addComponent(createHealthComponent(100)).addComponent(createWeaponComponent(20, 1));

			entity.removeComponent(COMPONENT_TYPES.HEALTH);

			expect(entity.hasComponent(COMPONENT_TYPES.HEALTH)).toBe(false);
			expect(entity.hasComponent(COMPONENT_TYPES.WEAPON)).toBe(true);
		});
	});

	describe("getAll()", () => {
		it("gibt leeres Array zurück bei neuer Entity", () => {
			const entity = new Entity();
			expect(entity.getAll()).toHaveLength(0);
		});

		it("gibt alle hinzugefügten Komponenten zurück", () => {
			const entity = new Entity();
			entity
				.addComponent(createHealthComponent(100))
				.addComponent(createWeaponComponent(20, 1))
				.addComponent(createMovementComponent(200, -450));

			expect(entity.getAll()).toHaveLength(3);
		});
	});
});

describe("Components", () => {
	describe("createHealthComponent()", () => {
		it("setzt hp = maxHp initial", () => {
			const h = createHealthComponent(150);
			expect(h.hp).toBe(150);
			expect(h.maxHp).toBe(150);
		});

		it("setzt invincible = false initial", () => {
			const h = createHealthComponent(100);
			expect(h.invincible).toBe(false);
		});

		it("hat korrekten type-String", () => {
			const h = createHealthComponent(100);
			expect(h.type).toBe(COMPONENT_TYPES.HEALTH);
		});
	});

	describe("createWeaponComponent()", () => {
		it("setzt damage und fireRate korrekt", () => {
			const w = createWeaponComponent(30, 3);
			expect(w.damage).toBe(30);
			expect(w.fireRate).toBe(3);
		});

		it("setzt lastFiredAt = 0 initial", () => {
			const w = createWeaponComponent(10, 1);
			expect(w.lastFiredAt).toBe(0);
		});
	});

	describe("createMovementComponent()", () => {
		it("setzt speed und jumpVelocity korrekt", () => {
			const m = createMovementComponent(200, -450);
			expect(m.speed).toBe(200);
			expect(m.jumpVelocity).toBe(-450);
		});

		it("setzt isOnGround = false initial", () => {
			const m = createMovementComponent(200, -450);
			expect(m.isOnGround).toBe(false);
		});

		it("setzt facingDirection = 'right' initial", () => {
			const m = createMovementComponent(200, -450);
			expect(m.facingDirection).toBe("right");
		});
	});
});
