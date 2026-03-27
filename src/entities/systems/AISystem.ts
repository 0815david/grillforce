import type { EntityManager } from "@/entities/EntityManager";
import { COMPONENT_TYPES } from "@/entities/components/index";
import type {
	AIComponent,
	HealthComponent,
	MovementComponent,
	WeaponComponent,
} from "@/entities/components/index";
import { HEALTH_EVENTS } from "@/entities/systems/HealthSystem";
import type { HealthSystem } from "@/entities/systems/HealthSystem";
import type { IEventEmitter } from "@/entities/systems/IEventEmitter";
import type { ProjectilePool } from "@/entities/systems/ProjectilePool";
import type Phaser from "phaser";

/**
 * AISystem — treibt alle Entities mit AIComponent an.
 *
 * State-Machine pro Gegner:
 *   patrol → [Spieler in aggroRange] → chase → [in attackRange] → attack
 *   attack → [Spieler außer Reichweite] → chase
 *   chase  → [Spieler verloren (>= aggroRange*1.5)] → patrol
 *   * → [hp <= 0] → dead
 *
 * Kein Pathfinding — simples Richtungs-Targeting (BroForce-Style).
 * Abgrund-Erkennung via hasTileBelow-Callback (entkoppelt von Phaser-Tilemap).
 */

/** Prüft ob an (x, y) Boden vorhanden ist — wird von GameScene bereitgestellt. */
export type HasTileBelowFn = (x: number, y: number) => boolean;

/**
 * Prüft ob zwischen zwei Punkten keine blockierenden Tiles liegen.
 * Wird von GameScene bereitgestellt — diskrete Schritte entlang der Verbindungslinie.
 */
export type HasLineOfSightFn = (fromX: number, fromY: number, toX: number, toY: number) => boolean;

export class AISystem {
	public constructor(
		private readonly em: EntityManager,
		private readonly healthSystem: HealthSystem,
		private readonly events: IEventEmitter,
		private readonly hasTileBelow: HasTileBelowFn,
		private readonly hasLineOfSight: HasLineOfSightFn,
	) {
		// Wenn eine Entity stirbt: auf dead-State setzen
		this.events.on(HEALTH_EVENTS.DIED, ({ entityId }: { entityId: number }) => {
			const entity = this.em.get(entityId);
			if (entity === undefined) {
				return;
			}
			const ai = entity.getComponent<AIComponent>(COMPONENT_TYPES.AI);
			if (ai !== undefined) {
				ai.state = "dead";
			}
		});
	}

	/**
	 * Aktualisiert alle AI-Entities.
	 *
	 * @param sprites    Map: entityId → Phaser Sprite (für Position + Velocity)
	 * @param playerX    Spieler-X in World-Koordinaten
	 * @param playerY    Spieler-Y in World-Koordinaten
	 * @param playerEntityId  Entity-ID des Spielers (für Schadensanwendung)
	 * @param now        scene.time.now
	 * @param pools      Alle verfügbaren Projektil-Pools — Gegner wählen selbst basierend auf WeaponComponent
	 */
	public update(
		sprites: ReadonlyMap<number, Phaser.Types.Physics.Arcade.SpriteWithDynamicBody>,
		playerX: number,
		playerY: number,
		playerEntityId: number,
		now: number,
		pools: ReadonlyMap<string, ProjectilePool>,
	): void {
		const aiEntities = this.em.query(COMPONENT_TYPES.AI, COMPONENT_TYPES.HEALTH);

		for (const entity of aiEntities) {
			const ai = entity.getComponent<AIComponent>(COMPONENT_TYPES.AI);
			const health = entity.getComponent<HealthComponent>(COMPONENT_TYPES.HEALTH);
			const movement = entity.getComponent<MovementComponent>(COMPONENT_TYPES.MOVEMENT);
			const weapon = entity.getComponent<WeaponComponent>(COMPONENT_TYPES.WEAPON);
			const sprite = sprites.get(entity.id);

			if (ai === undefined || health === undefined || sprite === undefined) {
				continue;
			}

			// Gegner mit WeaponComponent sind Fernkämpfer — passenden Pool heraussuchen
			const pool = weapon !== undefined ? pools.get("projectile_enemy") : undefined;

			if (ai.state === "dead") {
				sprite.setVelocityX(0);
				// Fliegende Gegner: nach Tod nach unten fallen lassen
				if (ai.isFlying) {
					sprite.setVelocityY(200);
				}
				continue;
			}

			const dx = playerX - sprite.x;
			const dy = playerY - sprite.y;
			const distToPlayer = Math.sqrt(dx * dx + dy * dy);
			const speed = movement?.speed ?? 80;

			switch (ai.state) {
				case "patrol":
					this.updatePatrol(ai, sprite, speed);
					if (
						distToPlayer <= ai.aggroRange &&
						this.hasLineOfSight(sprite.x, sprite.y, playerX, playerY)
					) {
						ai.state = "chase";
					}
					break;

				case "chase":
					this.updateChase(ai, sprite, dx, dy, distToPlayer, speed);
					if (distToPlayer <= ai.attackRange) {
						ai.state = "attack";
					} else if (
						distToPlayer > ai.aggroRange * 1.5 ||
						!this.hasLineOfSight(sprite.x, sprite.y, playerX, playerY)
					) {
						ai.state = "patrol";
					}
					break;

				case "attack":
					sprite.setVelocityX(0);
					if (distToPlayer > ai.attackRange) {
						ai.state = "chase";
						break;
					}
					this.updateAttack(
						ai,
						entity.id,
						sprite,
						dx,
						dy,
						playerEntityId,
						now,
						pool,
						weapon?.damage,
					);
					break;

				case "idle":
					sprite.setVelocityX(0);
					break;
			}

			// Sprite flippen je nach Laufrichtung
			if (sprite.body.velocity.x < 0) {
				sprite.setFlipX(true);
			} else if (sprite.body.velocity.x > 0) {
				sprite.setFlipX(false);
			}
		}
	}

	// ─── Private State-Handler ──────────────────────────────────────────────────

	private updatePatrol(
		ai: AIComponent,
		sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
		speed: number,
	): void {
		const leftBound = ai.patrolOriginX - ai.patrolRadius;
		const rightBound = ai.patrolOriginX + ai.patrolRadius;

		if (ai.isFlying) {
			// Fliegende Gegner: kein Abgrund-Sensor, Y-Pendel um patrolOriginY
			if (sprite.x <= leftBound) {
				ai.patrolDirection = 1;
			} else if (sprite.x >= rightBound) {
				ai.patrolDirection = -1;
			}
			sprite.setVelocityX(ai.patrolDirection * (speed * 0.5));

			// Sanft zur Y-Origin-Höhe zurückschweben
			const dyOrigin = ai.patrolOriginY - sprite.y;
			sprite.setVelocityY(Math.sign(dyOrigin) * Math.min(Math.abs(dyOrigin) * 2, speed * 0.4));
			return;
		}

		// Abgrund-Sensor: 12px vor dem Sprite, 20px unterhalb des Mittelpunkts
		const sensorX = sprite.x + ai.patrolDirection * 12;
		const sensorY = sprite.y + 20;
		const edgeAhead = !this.hasTileBelow(sensorX, sensorY);

		if (edgeAhead || sprite.x <= leftBound) {
			ai.patrolDirection = 1;
		} else if (sprite.x >= rightBound) {
			ai.patrolDirection = -1;
		}

		sprite.setVelocityX(ai.patrolDirection * (speed * 0.5));
	}

	private updateChase(
		ai: AIComponent,
		sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
		dx: number,
		dy: number,
		distToPlayer: number,
		speed: number,
	): void {
		if (distToPlayer < 4) {
			sprite.setVelocityX(0);
			return;
		}
		const dir = dx > 0 ? 1 : -1;

		if (ai.isFlying) {
			// Fliegende Gegner: kein Abgrund-Sensor, auch Y-Achse verfolgen
			sprite.setVelocityX(dir * speed);
			sprite.setVelocityY(Math.sign(dy) * Math.min(Math.abs(dy) * 1.5, speed * 0.8));
			return;
		}

		// Abgrund-Sensor: vor dem Sprite in Chase-Richtung prüfen
		const sensorX = sprite.x + dir * 12;
		const sensorY = sprite.y + 20;
		if (!this.hasTileBelow(sensorX, sensorY)) {
			// Grube voraus — stoppen statt reinfallen
			sprite.setVelocityX(0);
			return;
		}

		sprite.setVelocityX(dir * speed);
	}

	private updateAttack(
		ai: AIComponent,
		entityId: number,
		sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
		dx: number,
		dy: number,
		playerEntityId: number,
		now: number,
		pool?: ProjectilePool,
		damage = 10,
	): void {
		if (now - ai.lastAttackAt < ai.attackCooldownMs) {
			return;
		}
		ai.lastAttackAt = now;

		if (pool !== undefined) {
			// Fernkampf-Gegner: Projektil abfeuern
			const dirX = dx > 0 ? 1 : -1;
			const dirY = dy / Math.abs(dx || 1);
			pool.fire(sprite.x, sprite.y, dirX, dirY, 300, entityId, damage);
		} else {
			// Nahkampf: Schaden direkt auf Spieler anwenden
			this.healthSystem.applyDamage(playerEntityId, damage, 400);
		}
	}
}
