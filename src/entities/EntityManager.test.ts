import { Entity } from "@/entities/Entity";
import { EntityManager } from "@/entities/EntityManager";
import {
	COMPONENT_TYPES,
	createHealthComponent,
	createMovementComponent,
} from "@/entities/components/index";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

describe("EntityManager", () => {
	let em: EntityManager;

	beforeEach(() => {
		Entity.resetIdCounter();
		em = new EntityManager();
	});

	afterEach(() => {
		Entity.resetIdCounter();
	});

	it("erzeugt Entities mit aufsteigenden IDs", () => {
		const a = em.create();
		const b = em.create();
		expect(b.id).toBe(a.id + 1);
		expect(em.size).toBe(2);
	});

	it("destroy() entfernt Entity aus Manager", () => {
		const e = em.create();
		em.destroy(e.id);
		expect(em.get(e.id)).toBeUndefined();
		expect(em.size).toBe(0);
	});

	it("query() gibt Entities mit passenden Components zurück", () => {
		const a = em.create();
		a.addComponent(createHealthComponent(100));

		const b = em.create();
		b.addComponent(createHealthComponent(50)).addComponent(createMovementComponent(200, -400));

		const withHealth = em.query(COMPONENT_TYPES.HEALTH);
		expect(withHealth).toHaveLength(2);

		const withBoth = em.query(COMPONENT_TYPES.HEALTH, COMPONENT_TYPES.MOVEMENT);
		expect(withBoth).toHaveLength(1);
		expect(withBoth[0]?.id).toBe(b.id);
	});

	it("query() gibt leeres Array zurück wenn keine Treffer", () => {
		em.create();
		expect(em.query(COMPONENT_TYPES.HEALTH)).toHaveLength(0);
	});

	it("queryFirst() gibt erste passende Entity zurück", () => {
		const a = em.create();
		a.addComponent(createHealthComponent(100));
		em.create(); // kein Component

		const result = em.queryFirst(COMPONENT_TYPES.HEALTH);
		expect(result?.id).toBe(a.id);
	});

	it("queryFirst() gibt undefined zurück wenn kein Treffer", () => {
		em.create();
		expect(em.queryFirst(COMPONENT_TYPES.HEALTH)).toBeUndefined();
	});

	it("getComponent() gibt Component direkt zurück", () => {
		const e = em.create();
		e.addComponent(createHealthComponent(75));
		const health = em.getComponent<ReturnType<typeof createHealthComponent>>(
			e.id,
			COMPONENT_TYPES.HEALTH,
		);
		expect(health?.hp).toBe(75);
	});

	it("getComponent() gibt undefined zurück wenn Entity nicht existiert", () => {
		expect(em.getComponent(999, COMPONENT_TYPES.HEALTH)).toBeUndefined();
	});

	it("clear() entfernt alle Entities", () => {
		em.create();
		em.create();
		em.clear();
		expect(em.size).toBe(0);
	});

	it("getAll() gibt alle Entities zurück", () => {
		em.create();
		em.create();
		em.create();
		expect(em.getAll()).toHaveLength(3);
	});
});
