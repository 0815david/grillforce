import type { EntityManager } from "@/entities/EntityManager";
import { COMPONENT_TYPES } from "@/entities/components/index";
import type { HealthComponent } from "@/entities/components/index";
import type { IEventEmitter } from "@/entities/systems/IEventEmitter";

/** Event-Namen die das HealthSystem via scene.events emittet. */
export const HEALTH_EVENTS = {
	/** Payload: { entityId: number, damage: number, remainingHp: number } */
	DAMAGED: "health:damaged",
	/** Payload: { entityId: number } */
	HEALED: "health:healed",
	/** Payload: { entityId: number } */
	DIED: "health:died",
} as const;

/**
 * HealthSystem — verarbeitet Schaden, Heilung und Invincibility-Frames.
 *
 * Kein Phaser-State. Bekommt EntityManager + Phaser.Events.EventEmitter
 * übergeben und opiert rein auf HealthComponents.
 */
export class HealthSystem {
	public constructor(
		private readonly em: EntityManager,
		private readonly events: IEventEmitter,
	) {}

	/**
	 * Muss jeden Frame aufgerufen werden um Invincibility-Timer runterzuzählen.
	 */
	public update(delta: number): void {
		for (const entity of this.em.query(COMPONENT_TYPES.HEALTH)) {
			const health = entity.getComponent<HealthComponent>(COMPONENT_TYPES.HEALTH);
			if (health === undefined) {
				continue;
			}
			if (health.invincible) {
				health.invincibilityFrames = Math.max(0, health.invincibilityFrames - delta);
				if (health.invincibilityFrames <= 0) {
					health.invincible = false;
				}
			}
		}
	}

	/**
	 * Versucht einer Entity Schaden zuzufügen.
	 * Gibt false zurück wenn die Entity invincible ist oder keine HealthComponent hat.
	 *
	 * @param entityId  Ziel-Entity
	 * @param damage    Roher Schadenswert (> 0)
	 * @param invincibilityDurationMs  Wie lange die Entity nach dem Treffer unverwundbar bleibt (Standard: 800ms)
	 */
	public applyDamage(entityId: number, damage: number, invincibilityDurationMs = 800): boolean {
		const entity = this.em.get(entityId);
		if (entity === undefined) {
			return false;
		}
		const health = entity.getComponent<HealthComponent>(COMPONENT_TYPES.HEALTH);
		if (health === undefined || health.invincible) {
			return false;
		}

		health.hp = Math.max(0, health.hp - damage);
		health.invincible = true;
		health.invincibilityFrames = invincibilityDurationMs;

		this.events.emit(HEALTH_EVENTS.DAMAGED, {
			entityId,
			damage,
			remainingHp: health.hp,
		});

		if (health.hp <= 0) {
			this.events.emit(HEALTH_EVENTS.DIED, { entityId });
		}

		return true;
	}

	/**
	 * Heilt eine Entity um einen bestimmten Betrag, maximal bis maxHp.
	 */
	public applyHeal(entityId: number, amount: number): boolean {
		const entity = this.em.get(entityId);
		if (entity === undefined) {
			return false;
		}
		const health = entity.getComponent<HealthComponent>(COMPONENT_TYPES.HEALTH);
		if (health === undefined) {
			return false;
		}

		const before = health.hp;
		health.hp = Math.min(health.maxHp, health.hp + amount);

		if (health.hp !== before) {
			this.events.emit(HEALTH_EVENTS.HEALED, { entityId });
		}

		return true;
	}

	/**
	 * Gibt zurück ob eine Entity gerade invincible ist.
	 */
	public isInvincible(entityId: number): boolean {
		const health = this.em.getComponent<HealthComponent>(entityId, COMPONENT_TYPES.HEALTH);
		return health?.invincible ?? false;
	}

	/**
	 * Gibt zurück ob eine Entity tot ist (hp <= 0).
	 */
	public isDead(entityId: number): boolean {
		const health = this.em.getComponent<HealthComponent>(entityId, COMPONENT_TYPES.HEALTH);
		if (health === undefined) {
			return false;
		}
		return health.hp <= 0;
	}
}
