import { DEPTH, SPRITE_SCALE } from "@/config/constants";
import Phaser from "phaser";

/**
 * Projektil-Daten — was ein einzelnes Projektil weiß.
 */
export interface ProjectileData {
	/** Entity-ID des Schützen — für Kollisions-Ausschluss */
	readonly ownerId: number;
	/** Schaden den das Projektil anrichtet */
	readonly damage: number;
}

/**
 * ProjectilePool — Object-Pool für Phaser Arcade-Sprites.
 *
 * Warum Object-Pooling?
 * - GC-Pressure bei vielen Projektilen vermeiden (Mobile!)
 * - Phaser Group recycelt Sprites intern via `setActive(false)`
 *
 * Verwendung:
 *   const pool = new ProjectilePool(scene, "projectile_grillmeister");
 *   // Beim Schießen:
 *   pool.fire(x, y, 1, 0, 500, ownerId, 25);
 *   // Im update():
 *   pool.update();
 */
export class ProjectilePool {
	private readonly group: Phaser.Physics.Arcade.Group;

	/** Alle aktiven Projektile mit ihren Daten — für Kollisions-Queries. */
	private readonly activeData = new Map<Phaser.Physics.Arcade.Image, ProjectileData>();

	public constructor(
		private readonly scene: Phaser.Scene,
		private readonly textureKey: string,
		maxSize = 32,
	) {
		this.group = scene.physics.add.group({
			classType: Phaser.Physics.Arcade.Image,
			maxSize,
			runChildUpdate: false,
		});
	}

	/**
	 * Feuert ein Projektil ab.
	 *
	 * @param x          Spawn-X in World-Koordinaten
	 * @param y          Spawn-Y in World-Koordinaten
	 * @param dirX       Richtung X (-1 = links, 1 = rechts)
	 * @param dirY       Richtung Y (0 = horizontal, -1 = hoch)
	 * @param speed      Pixel pro Sekunde
	 * @param ownerId    Entity-ID des Schützen
	 * @param damage     Schadenspunkte
	 */
	public fire(
		x: number,
		y: number,
		dirX: number,
		dirY: number,
		speed: number,
		ownerId: number,
		damage: number,
	): Phaser.Physics.Arcade.Image | null {
		const projectile = this.group.get(x, y, this.textureKey) as Phaser.Physics.Arcade.Image | null;

		if (projectile === null) {
			// Pool voll — kein Projektil spawn
			return null;
		}

		projectile.setActive(true);
		projectile.setVisible(true);
		projectile.setDepth(DEPTH.PROJECTILES);
		projectile.setScale(SPRITE_SCALE);
		if (projectile.body !== null) {
			projectile.body.enable = true;
		}
		projectile.setPosition(x, y);

		// Körper-Größe: 8×6 px — breiter als die 4×4 Pixel-Darstellung,
		// damit horizontale Treffer zuverlässig erkannt werden.
		if (projectile.body instanceof Phaser.Physics.Arcade.Body) {
			projectile.body.setSize(8, 6);
			projectile.body.setOffset(4, 5); // zentriert im 16×16 Frame
			projectile.body.setAllowGravity(false);
		}

		// Richtungsvektor normalisieren
		const len = Math.sqrt(dirX * dirX + dirY * dirY);
		const nx = len > 0 ? dirX / len : 1;
		const ny = len > 0 ? dirY / len : 0;

		projectile.setVelocity(nx * speed, ny * speed);

		this.activeData.set(projectile, { ownerId, damage });

		return projectile;
	}

	/**
	 * Muss jeden Frame aufgerufen werden.
	 * Deaktiviert Projektile die die World-Bounds verlassen haben.
	 */
	public update(): void {
		const worldBounds = this.scene.physics.world.bounds;

		for (const child of this.group.getChildren()) {
			const proj = child as Phaser.Physics.Arcade.Image;
			if (!proj.active) {
				continue;
			}

			const { x, y } = proj;
			const outOfBounds =
				x < worldBounds.x - 64 ||
				x > worldBounds.right + 64 ||
				y < worldBounds.y - 64 ||
				y > worldBounds.bottom + 64;

			if (outOfBounds) {
				this.recycle(proj);
			}
		}
	}

	/** Gibt die aktiven Projektil-Sprites zurück (für Kollisions-Setup). */
	public getGroup(): Phaser.Physics.Arcade.Group {
		return this.group;
	}

	/** Gibt die Daten eines Projektils zurück. */
	public getData(projectile: Phaser.Physics.Arcade.Image): ProjectileData | undefined {
		return this.activeData.get(projectile);
	}

	/** Recycelt ein Projektil zurück in den Pool. */
	public recycle(projectile: Phaser.Physics.Arcade.Image): void {
		projectile.setActive(false);
		projectile.setVisible(false);
		projectile.setVelocity(0, 0);
		if (projectile.body instanceof Phaser.Physics.Arcade.Body) {
			projectile.body.enable = false;
		}
		this.activeData.delete(projectile);
	}

	/** Recycelt alle aktiven Projektile. */
	public recycleAll(): void {
		for (const child of this.group.getChildren()) {
			const proj = child as Phaser.Physics.Arcade.Image;
			if (proj.active) {
				this.recycle(proj);
			}
		}
	}
}
