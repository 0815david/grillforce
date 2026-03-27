import type Phaser from "phaser";

/**
 * ExplosiveBarrel — explodierendes Fass als Umwelt-Objekt.
 *
 * Kein ECS: zu simpel für den EntityManager-Overhead.
 * Nimmt Schaden von Spieler-Projektilen → explodiert bei 0 HP.
 * Explosion: AoE-Schaden im Radius + visueller Effekt.
 *
 * Verwendung in GameScene:
 *   const barrel = new ExplosiveBarrel(scene, x, y);
 *   // Overlap mit Projektil-Pools in setupCollisions() registrieren.
 */
export class ExplosiveBarrel {
	public readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

	private hp: number;
	private exploded = false;

	private static readonly MAX_HP = 1; // ein Treffer = sofortige Explosion
	private static readonly EXPLOSION_RADIUS = 80; // px
	private static readonly EXPLOSION_DAMAGE = 50;

	public constructor(
		private readonly scene: Phaser.Scene,
		x: number,
		y: number,
	) {
		this.hp = ExplosiveBarrel.MAX_HP;
		this.sprite = scene.physics.add.sprite(x, y, "barrel");
		this.sprite.setImmovable(true);
		this.sprite.body.setAllowGravity(false);
		this.sprite.setDepth(2);
		// Hitbox leicht kleiner als Sprite (48×48)
		this.sprite.body.setSize(36, 40);
		this.sprite.body.setOffset(6, 4);
		// Fass als Referenz im Data-Store ablegen (für GameScene-Lookup)
		this.sprite.setData("barrel", this);
	}

	/** Verursacht Schaden am Fass. Explodiert wenn HP auf 0 fallen. */
	public takeDamage(
		damage: number,
		onExplode: (x: number, y: number, radius: number, damage: number) => void,
	): void {
		if (this.exploded) {
			return;
		}
		this.hp = Math.max(0, this.hp - damage);
		this.flashHit();

		if (this.hp <= 0) {
			this.explode(onExplode);
		}
	}

	public isExploded(): boolean {
		return this.exploded;
	}

	// ─── Private ────────────────────────────────────────────────────────────

	private flashHit(): void {
		this.sprite.setTint(0xffffff);
		this.scene.time.delayedCall(80, () => {
			if (this.sprite.active) {
				this.sprite.clearTint();
			}
		});
	}

	private explode(onExplode: (x: number, y: number, radius: number, damage: number) => void): void {
		this.exploded = true;

		const { x, y } = this.sprite;

		// Sprite sofort deaktivieren (kein weiteres Overlap)
		this.sprite.setActive(false).setVisible(false);
		this.sprite.body.enable = false;

		// Explosions-Visuals
		this.playExplosionEffect(x, y);

		// AoE-Callback — GameScene berechnet wen es trifft
		onExplode(x, y, ExplosiveBarrel.EXPLOSION_RADIUS, ExplosiveBarrel.EXPLOSION_DAMAGE);

		// Sprite nach Animation endgültig zerstören
		this.scene.time.delayedCall(600, () => {
			this.sprite.destroy();
		});
	}

	/**
	 * Explosions-Effekt via Phaser-Graphics + Tween.
	 * Kein Partikel-System benötigt — Graphics reicht für den BroForce-Look.
	 *
	 * Ablauf:
	 *   1. Feuer-Kreis (orange/gelb) expandiert schnell
	 *   2. Rauch-Kreis (grau) folgt langsamer
	 *   3. Beide faden aus
	 */
	private playExplosionEffect(x: number, y: number): void {
		const scene = this.scene;

		// Feuer-Ring
		const fire = scene.add.graphics();
		fire.setDepth(5);

		// Rauch-Ring (etwas versetzt)
		const smoke = scene.add.graphics();
		smoke.setDepth(4);

		// Funken — kleine weiße Punkte
		const sparks = scene.add.graphics();
		sparks.setDepth(6);
		this.drawSparks(sparks, x, y, 1.0);

		// Feuer-Tween: schnell expandieren, dann ausblenden
		scene.tweens.add({
			targets: { r: 4, alpha: 1 },
			r: ExplosiveBarrel.EXPLOSION_RADIUS,
			alpha: 0,
			duration: 350,
			ease: "Quad.easeOut",
			onUpdate: (_tween, target: { r: number; alpha: number }) => {
				fire.clear();
				fire.fillStyle(0xff6600, target.alpha * 0.9);
				fire.fillCircle(x, y, target.r);
				fire.fillStyle(0xffcc00, target.alpha * 0.7);
				fire.fillCircle(x, y, target.r * 0.6);
				fire.fillStyle(0xfffde7, target.alpha * 0.5);
				fire.fillCircle(x, y, target.r * 0.3);
			},
			onComplete: () => {
				fire.destroy();
			},
		});

		// Rauch-Tween: langsamer, größer
		scene.tweens.add({
			targets: { r: 10, alpha: 0.6 },
			r: ExplosiveBarrel.EXPLOSION_RADIUS * 1.4,
			alpha: 0,
			duration: 600,
			ease: "Quad.easeIn",
			onUpdate: (_tween, target: { r: number; alpha: number }) => {
				smoke.clear();
				smoke.fillStyle(0x555555, target.alpha * 0.5);
				smoke.fillCircle(x, y - target.r * 0.2, target.r);
			},
			onComplete: () => {
				smoke.destroy();
			},
		});

		// Funken nach kurzer Zeit ausblenden
		scene.tweens.add({
			targets: sparks,
			alpha: 0,
			duration: 400,
			delay: 100,
			onComplete: () => {
				sparks.destroy();
			},
		});

		// Screen-Shake
		scene.cameras.main.shake(200, 0.01);
	}

	/** Zeichnet kleine Funken-Punkte radial um den Explosions-Mittelpunkt. */
	private drawSparks(g: Phaser.GameObjects.Graphics, cx: number, cy: number, alpha: number): void {
		const count = 12;
		const r = ExplosiveBarrel.EXPLOSION_RADIUS * 0.7;
		g.fillStyle(0xffd700, alpha);
		for (let i = 0; i < count; i++) {
			const angle = (i / count) * Math.PI * 2;
			const dist = r * (0.5 + Math.random() * 0.5);
			g.fillCircle(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 3);
		}
	}
}
