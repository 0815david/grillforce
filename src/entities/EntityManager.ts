import { Entity } from "@/entities/Entity";
import type { Component } from "@/entities/Entity";

/**
 * EntityManager — verwaltet alle lebenden Entities in der Spielwelt.
 *
 * Bewusst lightweight:
 * - Keine externe Abhängigkeit
 * - Kein globaler Singleton — wird von GameScene instanziiert und besessen
 * - Queries nach Component-Typ laufen linear über alle Entities
 *   (bei <500 Entities in einem Level kein Performance-Problem)
 */
export class EntityManager {
	private readonly entities = new Map<number, Entity>();

	/** Erzeugt eine neue Entity und registriert sie. */
	public create(): Entity {
		const entity = new Entity();
		this.entities.set(entity.id, entity);
		return entity;
	}

	/** Entfernt eine Entity aus dem Manager. */
	public destroy(entityId: number): void {
		this.entities.delete(entityId);
	}

	/** Gibt alle Entities zurück die ALLE angegebenen Component-Typen besitzen. */
	public query(...componentTypes: string[]): Entity[] {
		const result: Entity[] = [];
		for (const entity of this.entities.values()) {
			if (componentTypes.every((t) => entity.hasComponent(t))) {
				result.push(entity);
			}
		}
		return result;
	}

	/** Gibt eine Entity per ID zurück. */
	public get(entityId: number): Entity | undefined {
		return this.entities.get(entityId);
	}

	/** Alle aktiven Entities. */
	public getAll(): Entity[] {
		return Array.from(this.entities.values());
	}

	/** Anzahl lebender Entities. */
	public get size(): number {
		return this.entities.size;
	}

	/** Räumt alle Entities auf — z.B. beim Scene-Shutdown. */
	public clear(): void {
		this.entities.clear();
	}

	/**
	 * Hilfsmethode: Gibt die erste Entity zurück die alle angegebenen
	 * Component-Typen besitzt — oder undefined.
	 */
	public queryFirst(...componentTypes: string[]): Entity | undefined {
		for (const entity of this.entities.values()) {
			if (componentTypes.every((t) => entity.hasComponent(t))) {
				return entity;
			}
		}
		return undefined;
	}

	/**
	 * Hilfsmethode: Gibt einen typisierten Component einer Entity zurück.
	 * Wirf nie — gibt undefined zurück wenn nicht vorhanden.
	 */
	public getComponent<T extends Component>(entityId: number, componentType: string): T | undefined {
		return this.entities.get(entityId)?.getComponent<T>(componentType);
	}
}
