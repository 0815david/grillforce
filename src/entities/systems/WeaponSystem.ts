import type { EntityManager } from "@/entities/EntityManager";
import { COMPONENT_TYPES } from "@/entities/components/index";
import type { WeaponComponent } from "@/entities/components/index";
import type { ProjectilePool } from "@/entities/systems/ProjectilePool";

/**
 * WeaponSystem — verwaltet das Schießen für alle Entities mit WeaponComponent.
 *
 * Benötigt pro Helden-Typ einen eigenen ProjectilePool (verschiedene Texturen).
 * GameScene instanziiert alle Pools und gibt dem WeaponSystem eine Map mit.
 */
export class WeaponSystem {
	public constructor(
		private readonly em: EntityManager,
		/** textureKey → Pool */
		private readonly pools: ReadonlyMap<string, ProjectilePool>,
	) {}

	/**
	 * Versucht für eine Entity zu schießen.
	 *
	 * @param entityId       Schütze
	 * @param x              Spawn-X des Projektils
	 * @param y              Spawn-Y des Projektils
	 * @param dirX           Richtung (-1 | 0 | 1)
	 * @param dirY           Richtung (-1 | 0 | 1)
	 * @param projectileKey  Welcher Pool soll benutzt werden
	 * @param now            Aktueller Timestamp (scene.time.now)
	 * @returns true wenn Schuss abgefeuert wurde
	 */
	public tryFire(
		entityId: number,
		x: number,
		y: number,
		dirX: number,
		dirY: number,
		projectileKey: string,
		now: number,
	): boolean {
		const entity = this.em.get(entityId);
		if (entity === undefined) {
			return false;
		}

		const weapon = entity.getComponent<WeaponComponent>(COMPONENT_TYPES.WEAPON);
		if (weapon === undefined) {
			return false;
		}

		// Cooldown prüfen: fireRate = Schüsse/Sek → Cooldown = 1000 / fireRate ms
		const cooldownMs = 1000 / weapon.fireRate;
		if (now - weapon.lastFiredAt < cooldownMs) {
			return false;
		}

		const pool = this.pools.get(projectileKey);
		if (pool === undefined) {
			return false;
		}

		const projectile = pool.fire(x, y, dirX, dirY, weapon.projectileSpeed, entityId, weapon.damage);

		if (projectile === null) {
			return false;
		}

		weapon.lastFiredAt = now;
		return true;
	}

	/**
	 * Feuert sofort ein Projektil — ohne WeaponComponent-Cooldown zu prüfen.
	 * Gedacht für Spezial-Attacken, die ihren eigenen Cooldown (HeroComponent) haben.
	 *
	 * @param damage  Überschreibt den Waffen-Schaden (Spezial-Schaden)
	 * @returns true wenn Projektil gespawnt wurde
	 */
	public tryFireImmediate(
		entityId: number,
		x: number,
		y: number,
		dirX: number,
		dirY: number,
		projectileKey: string,
		damage: number,
	): boolean {
		const pool = this.pools.get(projectileKey);
		if (pool === undefined) {
			return false;
		}

		// Speed aus der WeaponComponent holen — Spezial nutzt dieselbe Geschwindigkeit
		const entity = this.em.get(entityId);
		const weapon = entity?.getComponent<WeaponComponent>(COMPONENT_TYPES.WEAPON);
		const speed = weapon?.projectileSpeed ?? 500;

		const projectile = pool.fire(x, y, dirX, dirY, speed, entityId, damage);
		return projectile !== null;
	}

	/** Muss jeden Frame aufgerufen werden — recycelt out-of-bounds Projektile. */
	public update(): void {
		for (const pool of this.pools.values()) {
			pool.update();
		}
	}

	/** Gibt einen Pool zurück — für Kollisions-Setup in GameScene. */
	public getPool(projectileKey: string): ProjectilePool | undefined {
		return this.pools.get(projectileKey);
	}

	/** Alle Pools — für batch Kollisions-Setup. */
	public getAllPools(): ReadonlyMap<string, ProjectilePool> {
		return this.pools;
	}
}
