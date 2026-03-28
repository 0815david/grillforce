import { DEPTH, SPRITE_SCALE } from "@/config/constants";
import type { ProjectilePool } from "@/entities/systems/ProjectilePool";
import Phaser from "phaser";

// ─── Boss-Typen ───────────────────────────────────────────────────────────────

export type BossId = "der_nachbar" | "butcher_king" | "mega_smoker_3000";

export type BossPhase = 1 | 2 | 3;

export interface BossDefinition {
	readonly id: BossId;
	readonly name: string;
	readonly maxHp: number;
	/** X-Position der Boss-Trigger-Zone (Spieler betritt → Boss spawnt) */
	readonly triggerX: number;
	readonly textureKey: string;
}

export const BOSS_DEFINITIONS: Record<BossId, BossDefinition> = {
	der_nachbar: {
		id: "der_nachbar",
		name: "Der Nachbar",
		maxHp: 300,
		triggerX: 3300,
		textureKey: "boss_nachbar",
	},
	butcher_king: {
		id: "butcher_king",
		name: "The Butcher King",
		maxHp: 500,
		triggerX: 3200, // Level 2
		textureKey: "boss_butcher_king",
	},
	mega_smoker_3000: {
		id: "mega_smoker_3000",
		name: "Mega-Smoker 3000",
		maxHp: 800,
		triggerX: 4200, // Level 3
		textureKey: "boss_mega_smoker",
	},
};

// ─── Boss-Callbacks die GameScene implementiert ───────────────────────────────

export interface BossCallbacks {
	onBossDefeated: (bossId: BossId) => void;
	onBossDamaged: (bossId: BossId, hp: number, maxHp: number) => void;
	onPlayerDamage: (damage: number, invincibilityMs: number) => void;
	spawnMeatMinion: (x: number, y: number) => void;
}

// ─── Boss-Instanz ─────────────────────────────────────────────────────────────

/**
 * Boss — eine einzelne Boss-Instanz mit Phasen-KI.
 *
 * Jeder Boss hat seine eigene Angriffsmuster-Logik.
 * BossSystem verwaltet alle aktiven Bosse und deren Update-Schleife.
 */
class Boss {
	public readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
	public readonly def: BossDefinition;

	private hp: number;
	private phase: BossPhase = 1;
	private lastAttackAt = 0;
	private lastSpecialAt = 0;
	private defeated = false;
	private triggered = false;

	// Angriffsmuster-State
	private minionSpawnCounter = 0;
	private smokerChargeActive = false;
	private chargeVelocityX = 0;

	public constructor(
		sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
		def: BossDefinition,
	) {
		this.sprite = sprite;
		this.def = def;
		this.hp = def.maxHp;
	}

	public isDefeated(): boolean {
		return this.defeated;
	}

	public isTriggered(): boolean {
		return this.triggered;
	}

	public trigger(): void {
		this.triggered = true;
		this.sprite.setActive(true).setVisible(true);
		// Physik wieder aktivieren — Body + Gravity einschalten
		this.sprite.body.enable = true;
		this.sprite.body.setAllowGravity(true);
		// Velocity auf 0 zurücksetzen damit kein akkumulierter Fall-Impuls wirkt
		this.sprite.body.setVelocity(0, 0);
	}

	public takeDamage(damage: number): boolean {
		if (this.defeated) {
			return false;
		}
		this.hp = Math.max(0, this.hp - damage);
		return this.hp <= 0;
	}

	public getHp(): number {
		return this.hp;
	}

	public getMaxHp(): number {
		return this.def.maxHp;
	}

	public getPhase(): BossPhase {
		return this.phase;
	}

	/**
	 * Phasen-Schwellwerte:
	 * - Phase 2: < 66% HP
	 * - Phase 3: < 33% HP
	 */
	private updatePhase(): void {
		const ratio = this.hp / this.def.maxHp;
		if (ratio < 0.33) {
			this.phase = 3;
		} else if (ratio < 0.66) {
			this.phase = 2;
		}
	}

	/**
	 * Update-Logik — wird jedes Frame vom BossSystem aufgerufen.
	 * Gibt true zurück wenn der Boss besiegt wurde (hp=0 + Animation fertig).
	 */
	public update(
		time: number,
		playerX: number,
		playerY: number,
		scene: Phaser.Scene,
		pool: ProjectilePool,
		callbacks: BossCallbacks,
	): void {
		if (this.defeated || !this.triggered) {
			return;
		}

		this.updatePhase();

		const dx = playerX - this.sprite.x;
		// Richtung zum Spieler
		this.sprite.setFlipX(dx < 0);

		switch (this.def.id) {
			case "der_nachbar":
				this.updateNachbar(time, playerX, playerY, scene, pool, callbacks);
				break;
			case "butcher_king":
				this.updateButcherKing(time, playerX, playerY, scene, pool, callbacks);
				break;
			case "mega_smoker_3000":
				this.updateMegaSmoker(time, playerX, playerY, scene, pool, callbacks);
				break;
		}
	}

	public markDefeated(): void {
		this.defeated = true;
	}

	// ─── Der Nachbar ─────────────────────────────────────────────────────────

	/**
	 * Der Nachbar — Phase 1: Gartenschlauch-Wasserstrahl.
	 *                Phase 2: Rasenmäher-Charge.
	 *
	 * Phase 1: Schießt einen Projektil-Strahl (3 Projektile burst) alle 1.2s.
	 *          Bewegt sich langsam auf den Spieler zu.
	 * Phase 2 (< 66% HP): Charge-Angriff — Sprint auf den Spieler (800px/s),
	 *          danach kurze Pause. Schlauch-Burst weiter aber schneller.
	 */
	private updateNachbar(
		time: number,
		playerX: number,
		playerY: number,
		scene: Phaser.Scene,
		pool: ProjectilePool,
		callbacks: BossCallbacks,
	): void {
		const ATTACK_COOLDOWN_MS = this.phase >= 2 ? 800 : 1200;
		const MOVE_SPEED = this.phase >= 2 ? 120 : 70;

		const dx = playerX - this.sprite.x;
		const dist = Math.abs(dx);
		const dirX = dx > 0 ? 1 : -1;

		// Phase 2: Rasenmäher-Charge
		if (this.phase >= 2) {
			if (this.smokerChargeActive) {
				// Charge läuft — weiter in Richtung Spieler
				this.sprite.setVelocityX(this.chargeVelocityX);
				// Charge endet nach 60px oder bei Wand
				if (dist < 24 || this.sprite.body.blocked.left || this.sprite.body.blocked.right) {
					this.smokerChargeActive = false;
					this.sprite.setVelocityX(0);
					// Nahkampf-Treffer
					if (dist < 40) {
						callbacks.onPlayerDamage(30, 600);
					}
				}
				return;
			}
			// Charge alle 3s auslösen
			if (time - this.lastSpecialAt > 3000 && dist < 400) {
				this.lastSpecialAt = time;
				this.smokerChargeActive = true;
				this.chargeVelocityX = dirX * 500;
				scene.cameras.main.shake(200, 0.009);
				return;
			}
		}

		// Normale Bewegung — auf Spieler zuhalten wenn zu weit
		if (dist > 160) {
			this.sprite.setVelocityX(dirX * MOVE_SPEED);
		} else {
			this.sprite.setVelocityX(0);
		}

		// Gartenschlauch-Burst
		if (time - this.lastAttackAt > ATTACK_COOLDOWN_MS && dist < 350) {
			this.lastAttackAt = time;
			const projY = this.sprite.y - 4;
			const burstCount = this.phase >= 2 ? 3 : 2;
			for (let i = 0; i < burstCount; i++) {
				const delay = i * 120;
				scene.time.delayedCall(delay, () => {
					pool.fire(
						this.sprite.x + dirX * 28,
						projY,
						dirX,
						0,
						320,
						-1, // entityId -1 = Boss-Projektil
						this.phase >= 2 ? 18 : 12,
					);
				});
			}
		}

		// Spieler-Kontakt-Schaden
		const pdx = Math.abs(playerX - this.sprite.x);
		const pdy = Math.abs(playerY - this.sprite.y);
		if (pdx < 28 && pdy < 32) {
			callbacks.onPlayerDamage(15, 700);
		}
	}

	// ─── The Butcher King ─────────────────────────────────────────────────────

	/**
	 * The Butcher King — Phase 1: Fleischaxt-Schwung (Nahkampf AoE).
	 *                    Phase 2: Schockwelle (horizontal rollende Projektile).
	 *                    Phase 3: Meat-Minions spawnen + alle Angriffe.
	 *
	 * Phase 1: Langsam, mächtiger Nahkampf-Schwung alle 1.5s (AoE 50px).
	 * Phase 2: Zusätzlich Schockwelle am Boden (2 Projektile links + rechts).
	 * Phase 3: Spawnt alle 5s 2 Meat-Minions (Würstchen-Zombie-Typ).
	 */
	private updateButcherKing(
		time: number,
		playerX: number,
		playerY: number,
		scene: Phaser.Scene,
		pool: ProjectilePool,
		callbacks: BossCallbacks,
	): void {
		const MOVE_SPEED = this.phase >= 3 ? 80 : this.phase === 2 ? 65 : 50;
		const dx = playerX - this.sprite.x;
		const dist = Math.abs(dx);
		const dirX = dx > 0 ? 1 : -1;

		// Langsame Bewegung auf Spieler zu
		if (dist > 80) {
			this.sprite.setVelocityX(dirX * MOVE_SPEED);
		} else {
			this.sprite.setVelocityX(0);
		}

		// Phase 1+: Fleischaxt-Schwung (Nahkampf-AoE)
		const axeAoERange = 50;
		if (time - this.lastAttackAt > (this.phase >= 3 ? 1000 : 1500) && dist < axeAoERange + 20) {
			this.lastAttackAt = time;
			scene.cameras.main.shake(250, 0.012);
			// AoE-Schaden
			const pdx = Math.abs(playerX - this.sprite.x);
			const pdy = Math.abs(playerY - this.sprite.y);
			if (pdx < axeAoERange && pdy < 40) {
				callbacks.onPlayerDamage(25, 500);
			}
			// Visueller Schwung-Bogen
			const g = scene.add.graphics();
			g.setDepth(DEPTH.ENEMIES + 2);
			g.lineStyle(4, 0x8b0000, 0.9);
			g.beginPath();
			g.arc(
				this.sprite.x + dirX * 16,
				this.sprite.y,
				axeAoERange,
				dirX > 0 ? -0.6 : Math.PI + 0.6,
				dirX > 0 ? 0.6 : Math.PI - 0.6,
			);
			g.strokePath();
			scene.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
		}

		// Phase 2+: Schockwelle
		if (this.phase >= 2 && time - this.lastSpecialAt > 2500) {
			this.lastSpecialAt = time;
			// 2 Projektile auseinander
			pool.fire(this.sprite.x, this.sprite.y + 8, 1, 0, 280, -1, 20);
			pool.fire(this.sprite.x, this.sprite.y + 8, -1, 0, 280, -1, 20);
			scene.cameras.main.shake(150, 0.006);
		}

		// Phase 3: Meat-Minions spawnen
		if (this.phase === 3 && time - this.lastSpecialAt > 5000) {
			this.minionSpawnCounter++;
			if (this.minionSpawnCounter % 2 === 0) {
				// Nur alle 2 Schockwellen = ~alle 5s effektiv
				callbacks.spawnMeatMinion(this.sprite.x - 80, this.sprite.y);
				callbacks.spawnMeatMinion(this.sprite.x + 80, this.sprite.y);
			}
		}
	}

	// ─── Mega-Smoker 3000 ─────────────────────────────────────────────────────

	/**
	 * Mega-Smoker 3000 — 3-Phasen-Mechanik.
	 *
	 * Phase 1: Rauchwolken-Bombardement (5 Projektile fächerförmig).
	 * Phase 2 (< 66%): Zusätzlich Boden-Flammen (Projektile nach unten + Splash).
	 *                  Bewegt sich schneller.
	 * Phase 3 (< 33%): Berserker-Modus — alle Cooldowns halbiert,
	 *                  360°-Salve (8 Projektile), Charge-Angriff wie Nachbar.
	 */
	private updateMegaSmoker(
		time: number,
		playerX: number,
		playerY: number,
		scene: Phaser.Scene,
		pool: ProjectilePool,
		callbacks: BossCallbacks,
	): void {
		const MOVE_SPEED = this.phase === 3 ? 160 : this.phase === 2 ? 110 : 80;
		const MAIN_COOLDOWN = this.phase === 3 ? 800 : this.phase === 2 ? 1200 : 1800;

		const dx = playerX - this.sprite.x;
		const dist = Math.abs(dx);
		const dirX = dx > 0 ? 1 : -1;

		// Phase 3: Charge
		if (this.phase === 3 && this.smokerChargeActive) {
			this.sprite.setVelocityX(this.chargeVelocityX);
			if (dist < 28 || this.sprite.body.blocked.left || this.sprite.body.blocked.right) {
				this.smokerChargeActive = false;
				this.sprite.setVelocityX(0);
				if (dist < 44) {
					callbacks.onPlayerDamage(40, 700);
				}
			}
			return;
		}

		// Bewegung
		if (dist > 140) {
			this.sprite.setVelocityX(dirX * MOVE_SPEED);
		} else {
			this.sprite.setVelocityX(0);
		}

		// Hauptangriff: Rauch-Fächer
		if (time - this.lastAttackAt > MAIN_COOLDOWN && dist < 400) {
			this.lastAttackAt = time;
			const cx = this.sprite.x + dirX * 24;
			const cy = this.sprite.y;

			if (this.phase === 3) {
				// 360°-Salve: 8 Projektile
				const count = 8;
				for (let i = 0; i < count; i++) {
					const angle = (i / count) * Math.PI * 2;
					pool.fire(cx, cy, Math.cos(angle), Math.sin(angle), 260, -1, 22);
				}
				scene.cameras.main.shake(300, 0.014);
				scene.cameras.main.flash(60, 255, 100, 0);
			} else {
				// 5-Projektil-Fächer in Richtung Spieler
				const angles = [-0.5, -0.25, 0, 0.25, 0.5];
				for (const vy of angles) {
					pool.fire(cx, cy, dirX, vy, 300, -1, 14);
				}
			}
		}

		// Phase 2+: Boden-Flammen
		if (this.phase >= 2 && time - this.lastSpecialAt > 2200) {
			this.lastSpecialAt = time;
			// 3 Flammen-Projektile schräg nach unten
			for (const vy of [0.6, 0.9, 1.2]) {
				pool.fire(this.sprite.x + dirX * 16, this.sprite.y + 8, dirX, vy, 240, -1, 16);
			}
		}

		// Phase 3: Charge auslösen
		if (this.phase === 3 && time - this.lastSpecialAt > 4000 && dist < 350) {
			this.lastSpecialAt = time;
			this.smokerChargeActive = true;
			this.chargeVelocityX = dirX * 600;
			scene.cameras.main.shake(250, 0.01);
		}

		// Kontakt-Schaden
		const pdx = Math.abs(playerX - this.sprite.x);
		const pdy = Math.abs(playerY - this.sprite.y);
		if (pdx < 32 && pdy < 36) {
			callbacks.onPlayerDamage(20, 600);
		}
	}
}

// ─── BossSystem ───────────────────────────────────────────────────────────────

/**
 * BossSystem — verwaltet alle Boss-Instanzen einer GameScene.
 *
 * Verantwortlich für:
 * - Boss-Texturen generieren (createBossTextures)
 * - Boss-Instanzen spawnen + Trigger-Zones
 * - Update-Schleife: Phasen-KI, Projektile, Feedback
 * - Overlap-Registrierung (Spieler-Projektile → Boss)
 * - Boss-Tod-Handling (Animation + Callback)
 */
export class BossSystem {
	private readonly scene: Phaser.Scene;
	private readonly bosses: Boss[] = [];
	private readonly callbacks: BossCallbacks;
	private readonly pool: ProjectilePool;
	private readonly groundLayer: Phaser.Tilemaps.TilemapLayer | null;
	private readonly platformLayer: Phaser.Tilemaps.TilemapLayer | null;
	private readonly fallbackGroup: Phaser.Physics.Arcade.StaticGroup | null;

	/** HP-Balken-Grafik für den aktiven Boss (oben auf dem Bildschirm) */
	private bossHpBar: Phaser.GameObjects.Graphics | null = null;
	private bossHpText: Phaser.GameObjects.Text | null = null;
	private bossNameText: Phaser.GameObjects.Text | null = null;

	public constructor(
		scene: Phaser.Scene,
		pool: ProjectilePool,
		callbacks: BossCallbacks,
		groundLayer: Phaser.Tilemaps.TilemapLayer | null,
		platformLayer: Phaser.Tilemaps.TilemapLayer | null,
		fallbackGroup: Phaser.Physics.Arcade.StaticGroup | null,
	) {
		this.scene = scene;
		this.pool = pool;
		this.callbacks = callbacks;
		this.groundLayer = groundLayer;
		this.platformLayer = platformLayer;
		this.fallbackGroup = fallbackGroup;
	}

	/**
	 * Spawnt einen Boss an der angegebenen Position.
	 * Boss ist initial unsichtbar und inaktiv — wird durch Trigger-Zone aktiviert.
	 *
	 * @param bossId - welcher Boss
	 * @param x - Spawn-X-Position
	 * @param y - Spawn-Y-Position (Boden-Mittelpunkt)
	 * @returns die Boss-Instanz (zum Registrieren von Overlaps)
	 */
	public spawnBoss(bossId: BossId, x: number, y: number): Boss {
		const def = BOSS_DEFINITIONS[bossId];

		// Sprite spawnen — initial unsichtbar bis Trigger
		const sprite = this.scene.physics.add.sprite(x, y, def.textureKey);
		sprite.setDepth(DEPTH.ENEMIES + 1);
		sprite.setScale(SPRITE_SCALE * 2); // Bosse sind doppelt so groß
		sprite.setCollideWorldBounds(true);
		sprite.body.setSize(44, 44);
		sprite.body.setOffset(2, 2);
		sprite.setActive(false).setVisible(false);
		// Physik deaktivieren solange Boss noch nicht getriggert ist —
		// setActive(false) allein reicht nicht, weil Phaser dann die Body-Kollision
		// deaktiviert aber Gravity weiter wirkt → Boss fällt durch den Boden.
		sprite.body.enable = false;
		sprite.body.setAllowGravity(false);

		// Boden-Kollision
		if (this.groundLayer !== null) {
			this.scene.physics.add.collider(sprite, this.groundLayer);
		}
		if (this.platformLayer !== null) {
			this.scene.physics.add.collider(sprite, this.platformLayer);
		}
		if (this.fallbackGroup !== null) {
			this.scene.physics.add.collider(sprite, this.fallbackGroup);
		}

		const boss = new Boss(sprite, def);
		this.bosses.push(boss);
		return boss;
	}

	/**
	 * Erstellt eine unsichtbare Trigger-Zone vor einem Boss.
	 * Wenn der Spieler die Zone betritt → Boss wird aktiviert + HP-Bar erscheint.
	 */
	public setupBossTrigger(
		boss: Boss,
		playerSprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
	): void {
		const triggerX = boss.def.triggerX;
		const levelH = this.scene.physics.world.bounds.height;

		const zone = this.scene.add.zone(triggerX, levelH / 2, 32, levelH);
		this.scene.physics.world.enable(zone, Phaser.Physics.Arcade.STATIC_BODY);

		this.scene.physics.add.overlap(playerSprite, zone, () => {
			if (!boss.isTriggered()) {
				boss.trigger();
				zone.destroy();
				this.showBossHpBar(boss);
				this.scene.cameras.main.flash(400, 200, 0, 0);
				this.scene.cameras.main.shake(300, 0.015);
			}
		});
	}

	/**
	 * Registriert Overlap zwischen Spieler-Projektilen und Boss-Sprites.
	 * Muss nach spawnBoss() aufgerufen werden.
	 *
	 * @param playerPoolKeys - alle Spieler-Projektil-Pool-Schlüssel
	 * @param getPool - Callback um einen Pool per Key zu holen
	 */
	public setupBossOverlaps(
		playerPoolKeys: readonly string[],
		getPool: (key: string) => ProjectilePool | undefined,
	): void {
		for (const boss of this.bosses) {
			for (const key of playerPoolKeys) {
				const pool = getPool(key);
				if (pool === undefined) {
					continue;
				}
				this.scene.physics.add.overlap(pool.getGroup(), boss.sprite, (obj1) => {
					const proj = obj1 as Phaser.Physics.Arcade.Image;
					if (!(proj.active && boss.isTriggered()) || boss.isDefeated()) {
						return;
					}
					const data = pool.getData(proj);
					if (data === undefined) {
						return;
					}
					pool.recycle(proj);
					this.hitBoss(boss, data.damage);
				});
			}
		}
	}

	/** Update-Schleife — wird in GameScene.update() aufgerufen. */
	public update(time: number, playerX: number, playerY: number): void {
		for (const boss of this.bosses) {
			if (!boss.isTriggered() || boss.isDefeated()) {
				continue;
			}
			boss.update(time, playerX, playerY, this.scene, this.pool, this.callbacks);
			this.updateBossHpBar(boss);
		}
	}

	/** Registriert Overlap zwischen Boss-Projektilen und Spieler-Sprite. */
	public setupBossProjectileOverlap(
		playerSprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
	): void {
		this.scene.physics.add.overlap(this.pool.getGroup(), playerSprite, (obj1) => {
			const proj = obj1 as Phaser.Physics.Arcade.Image;
			if (!proj.active) {
				return;
			}
			const data = this.pool.getData(proj);
			if (data === undefined) {
				return;
			}
			this.pool.recycle(proj);
			this.callbacks.onPlayerDamage(data.damage, 500);
		});
	}

	public destroy(): void {
		this.bossHpBar?.destroy();
		this.bossHpText?.destroy();
		this.bossNameText?.destroy();
	}

	// ─── Privat ───────────────────────────────────────────────────────────────

	private hitBoss(boss: Boss, damage: number): void {
		// Treffer-Feedback
		boss.sprite.setTint(0xffffff);
		this.scene.time.delayedCall(80, () => {
			if (boss.sprite.active) {
				boss.sprite.clearTint();
			}
		});

		const defeated = boss.takeDamage(damage);
		this.callbacks.onBossDamaged(boss.def.id, boss.getHp(), boss.getMaxHp());

		if (defeated) {
			this.defeatBoss(boss);
		}
	}

	private defeatBoss(boss: Boss): void {
		boss.markDefeated();

		// Explosion-Effekte
		const cx = boss.sprite.x;
		const cy = boss.sprite.y;

		for (let i = 0; i < 5; i++) {
			this.scene.time.delayedCall(i * 180, () => {
				const ox = (Math.random() - 0.5) * 60;
				const oy = (Math.random() - 0.5) * 40;
				const g = this.scene.add.graphics();
				g.setDepth(DEPTH.ENEMIES + 5);
				g.fillStyle(0xff6600, 0.8);
				g.fillCircle(cx + ox, cy + oy, 20 + Math.random() * 16);
				g.fillStyle(0xffcc00, 0.6);
				g.fillCircle(cx + ox, cy + oy, 10 + Math.random() * 8);
				this.scene.tweens.add({
					targets: g,
					alpha: 0,
					scaleX: 2,
					scaleY: 2,
					duration: 400,
					onComplete: () => g.destroy(),
				});
			});
		}

		// Sprite-Tod-Animation
		this.scene.tweens.add({
			targets: boss.sprite,
			alpha: 0,
			y: boss.sprite.y + 20,
			duration: 600,
			delay: 500,
			onComplete: () => {
				boss.sprite.destroy();
			},
		});

		// HP-Bar ausblenden
		this.scene.time.delayedCall(700, () => {
			this.hideBossHpBar();
		});

		this.scene.cameras.main.shake(600, 0.018);
		this.scene.cameras.main.flash(200, 255, 200, 0);

		this.callbacks.onBossDefeated(boss.def.id);
	}

	private showBossHpBar(boss: Boss): void {
		this.hideBossHpBar();

		this.bossHpBar = this.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.UI);

		this.bossNameText = this.scene.add
			.text(this.scene.cameras.main.width / 2, this.scene.cameras.main.height - 40, boss.def.name, {
				fontSize: "7px",
				color: "#ffcc00",
				fontFamily: "monospace",
				stroke: "#000",
				strokeThickness: 2,
			})
			.setScrollFactor(0)
			.setDepth(DEPTH.UI)
			.setOrigin(0.5, 1);

		this.bossHpText = this.scene.add
			.text(this.scene.cameras.main.width / 2, this.scene.cameras.main.height - 14, "", {
				fontSize: "5px",
				color: "#ffffff",
				fontFamily: "monospace",
				stroke: "#000",
				strokeThickness: 1,
			})
			.setScrollFactor(0)
			.setDepth(DEPTH.UI)
			.setOrigin(0.5, 1);

		this.updateBossHpBar(boss);
	}

	private updateBossHpBar(boss: Boss): void {
		if (this.bossHpBar === null) {
			return;
		}
		const BAR_W = 160;
		const BAR_H = 8;
		const BAR_X = (this.scene.cameras.main.width - BAR_W) / 2;
		const BAR_Y = this.scene.cameras.main.height - 20;
		const ratio = Math.max(0, boss.getHp() / boss.getMaxHp());

		this.bossHpBar.clear();
		// Hintergrund
		this.bossHpBar.fillStyle(0x222222, 0.85);
		this.bossHpBar.fillRect(BAR_X - 2, BAR_Y - 2, BAR_W + 4, BAR_H + 4);
		// HP
		const color = ratio > 0.66 ? 0x44cc44 : ratio > 0.33 ? 0xffaa00 : 0xff2222;
		this.bossHpBar.fillStyle(color, 1);
		this.bossHpBar.fillRect(BAR_X, BAR_Y, BAR_W * ratio, BAR_H);
		// Phasen-Marker
		this.bossHpBar.lineStyle(1, 0xffffff, 0.4);
		this.bossHpBar.lineBetween(BAR_X + BAR_W * 0.33, BAR_Y, BAR_X + BAR_W * 0.33, BAR_Y + BAR_H);
		this.bossHpBar.lineBetween(BAR_X + BAR_W * 0.66, BAR_Y, BAR_X + BAR_W * 0.66, BAR_Y + BAR_H);

		this.bossHpText?.setText(`${boss.getHp()} / ${boss.getMaxHp()}`);
	}

	private hideBossHpBar(): void {
		this.bossHpBar?.destroy();
		this.bossHpText?.destroy();
		this.bossNameText?.destroy();
		this.bossHpBar = null;
		this.bossHpText = null;
		this.bossNameText = null;
	}
}

// ─── Textur-Generator ────────────────────────────────────────────────────────

/**
 * Generiert Placeholder-Texturen für alle 3 Bosse (96×96px — doppelt so groß).
 * Muss in GameScene.create() aufgerufen werden vor dem ersten Boss-Spawn.
 */
export function createBossTextures(scene: Phaser.Scene): void {
	const BOSS_SIZE = 96;

	function registerBoss(key: string, drawFn: (ctx: CanvasRenderingContext2D) => void): void {
		if (scene.textures.exists(key)) {
			return;
		}
		const canvas = document.createElement("canvas");
		canvas.width = BOSS_SIZE;
		canvas.height = BOSS_SIZE;
		const ctx = canvas.getContext("2d");
		if (ctx === null) {
			return;
		}
		drawFn(ctx);
		scene.textures.addCanvas(key, canvas);
		const tex = scene.textures.get(key);
		tex.add(0, 0, 0, 0, BOSS_SIZE, BOSS_SIZE);
	}

	// Der Nachbar: übergewichtiger Nachbar im Bademantel mit Gartenschlauch
	registerBoss("boss_nachbar", (ctx) => {
		// Körper (Bademantel, blaugrau)
		ctx.fillStyle = "#5c7a8a";
		ctx.beginPath();
		ctx.ellipse(48, 62, 28, 34, 0, 0, Math.PI * 2);
		ctx.fill();
		// Bademantel-Kragen (weiß)
		ctx.fillStyle = "#e8e8e8";
		ctx.beginPath();
		ctx.moveTo(36, 38);
		ctx.lineTo(48, 50);
		ctx.lineTo(60, 38);
		ctx.fill();
		// Bauch-Linie
		ctx.strokeStyle = "#3d5566";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(48, 50);
		ctx.lineTo(48, 82);
		ctx.stroke();
		// Kopf
		ctx.fillStyle = "#f4c07a";
		ctx.beginPath();
		ctx.ellipse(48, 28, 18, 20, 0, 0, Math.PI * 2);
		ctx.fill();
		// Haare (grau, Haarkranz)
		ctx.fillStyle = "#9e9e9e";
		ctx.beginPath();
		ctx.arc(48, 14, 16, Math.PI, 0);
		ctx.fill();
		// Gesicht: Schnauzer
		ctx.fillStyle = "#8d6e63";
		ctx.fillRect(40, 31, 16, 4);
		// Augen (wütend)
		ctx.fillStyle = "#222";
		ctx.fillRect(38, 24, 5, 4);
		ctx.fillRect(53, 24, 5, 4);
		// Augenbrauen (zusammengezogen)
		ctx.strokeStyle = "#333";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(36, 21);
		ctx.lineTo(44, 24);
		ctx.moveTo(52, 24);
		ctx.lineTo(60, 21);
		ctx.stroke();
		// Gartenschlauch (grün, am Arm)
		ctx.strokeStyle = "#2e7d32";
		ctx.lineWidth = 5;
		ctx.beginPath();
		ctx.moveTo(68, 52);
		ctx.quadraticCurveTo(80, 58, 84, 48);
		ctx.stroke();
		// Schlauch-Düse (grau)
		ctx.fillStyle = "#607d8b";
		ctx.fillRect(80, 42, 10, 6);
		// Beine (rote Schlappen)
		ctx.fillStyle = "#c62828";
		ctx.fillRect(30, 88, 16, 8);
		ctx.fillRect(50, 88, 16, 8);
	});

	// The Butcher King: massiger Metzger mit Fleischaxt und Krone
	registerBoss("boss_butcher_king", (ctx) => {
		// Körper (blutiges Schürzenteil)
		ctx.fillStyle = "#bf360c";
		ctx.beginPath();
		ctx.ellipse(48, 62, 30, 36, 0, 0, Math.PI * 2);
		ctx.fill();
		// Schürze (weiß-rot gefleckt)
		ctx.fillStyle = "#efebe9";
		ctx.beginPath();
		ctx.ellipse(48, 68, 18, 24, 0, 0, Math.PI * 2);
		ctx.fill();
		// Blutflecken auf Schürze
		ctx.fillStyle = "#b71c1c";
		for (const [bx, by, br] of [
			[44, 60, 4] as [number, number, number],
			[52, 72, 3] as [number, number, number],
			[46, 78, 2.5] as [number, number, number],
		]) {
			ctx.beginPath();
			ctx.ellipse(bx, by, br, br * 0.7, 0.3, 0, Math.PI * 2);
			ctx.fill();
		}
		// Kopf (kräftig)
		ctx.fillStyle = "#e8a87c";
		ctx.beginPath();
		ctx.ellipse(48, 26, 20, 22, 0, 0, Math.PI * 2);
		ctx.fill();
		// Krone
		ctx.fillStyle = "#ffd600";
		ctx.beginPath();
		ctx.moveTo(28, 16);
		ctx.lineTo(28, 8);
		ctx.lineTo(34, 14);
		ctx.lineTo(40, 4);
		ctx.lineTo(48, 10);
		ctx.lineTo(56, 4);
		ctx.lineTo(62, 14);
		ctx.lineTo(68, 8);
		ctx.lineTo(68, 16);
		ctx.closePath();
		ctx.fill();
		ctx.strokeStyle = "#ff8f00";
		ctx.lineWidth = 1;
		ctx.stroke();
		// Augen (rot, wütend)
		ctx.fillStyle = "#dd0000";
		ctx.fillRect(36, 20, 7, 5);
		ctx.fillRect(53, 20, 7, 5);
		// Mund (grinsen)
		ctx.strokeStyle = "#5d2e0c";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(48, 34, 8, 0.2, Math.PI - 0.2);
		ctx.stroke();
		// Fleischaxt (rechts)
		ctx.fillStyle = "#b0bec5";
		ctx.fillRect(72, 28, 10, 36);
		ctx.fillStyle = "#78909c";
		ctx.beginPath();
		ctx.moveTo(82, 28);
		ctx.lineTo(92, 18);
		ctx.lineTo(96, 36);
		ctx.lineTo(82, 40);
		ctx.closePath();
		ctx.fill();
		// Klinge-Reflex
		ctx.strokeStyle = "#eceff1";
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(88, 21);
		ctx.lineTo(93, 32);
		ctx.stroke();
		// Beine (massive Stiefel)
		ctx.fillStyle = "#4e342e";
		ctx.fillRect(28, 88, 20, 8);
		ctx.fillRect(52, 88, 20, 8);
	});

	// Mega-Smoker 3000: mechanischer Smoker-Grill auf Rädern
	registerBoss("boss_mega_smoker", (ctx) => {
		// Haupt-Corpus (Smoker-Trommel, schwarz-grau)
		ctx.fillStyle = "#212121";
		ctx.beginPath();
		ctx.roundRect(12, 20, 72, 52, 8);
		ctx.fill();
		// Metallic-Glanz oben
		ctx.fillStyle = "#424242";
		ctx.beginPath();
		ctx.roundRect(12, 20, 72, 16, [8, 8, 0, 0]);
		ctx.fill();
		// Nieten
		ctx.fillStyle = "#757575";
		for (const [nx, ny] of [
			[20, 28],
			[36, 28],
			[52, 28],
			[68, 28],
			[20, 60],
			[68, 60],
		] as [number, number][]) {
			ctx.beginPath();
			ctx.arc(nx, ny, 3, 0, Math.PI * 2);
			ctx.fill();
		}
		// Rauch-Schornstein (oben links)
		ctx.fillStyle = "#37474f";
		ctx.fillRect(18, 4, 12, 20);
		ctx.fillStyle = "#546e7a";
		ctx.fillRect(16, 2, 16, 6);
		// Rauch-Schornstein 2 (oben rechts)
		ctx.fillRect(64, 4, 12, 20);
		ctx.fillRect(62, 2, 16, 6);
		// Augen (glühende Kohle-Augen — LED-rot)
		ctx.fillStyle = "#ff1744";
		ctx.beginPath();
		ctx.arc(32, 40, 8, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(64, 40, 8, 0, Math.PI * 2);
		ctx.fill();
		// Pupillen
		ctx.fillStyle = "#ff5252";
		ctx.beginPath();
		ctx.arc(32, 40, 4, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(64, 40, 4, 0, Math.PI * 2);
		ctx.fill();
		// Mund-Grill (Metallstäbe)
		ctx.strokeStyle = "#ff6d00";
		ctx.lineWidth = 2;
		for (let i = 0; i < 5; i++) {
			ctx.beginPath();
			ctx.moveTo(28 + i * 9, 54);
			ctx.lineTo(28 + i * 9, 66);
			ctx.stroke();
		}
		ctx.strokeStyle = "#424242";
		ctx.lineWidth = 1;
		ctx.strokeRect(24, 52, 48, 16);
		// Räder
		ctx.fillStyle = "#424242";
		ctx.beginPath();
		ctx.arc(22, 80, 12, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(74, 80, 12, 0, Math.PI * 2);
		ctx.fill();
		// Radspeichen
		ctx.strokeStyle = "#757575";
		ctx.lineWidth = 2;
		for (const cx2 of [22, 74]) {
			for (let i = 0; i < 4; i++) {
				const a = (i / 4) * Math.PI * 2;
				ctx.beginPath();
				ctx.moveTo(cx2, 80);
				ctx.lineTo(cx2 + Math.cos(a) * 10, 80 + Math.sin(a) * 10);
				ctx.stroke();
			}
		}
		// Griff (rechts, Stahl)
		ctx.fillStyle = "#90a4ae";
		ctx.fillRect(86, 36, 8, 24);
		ctx.fillRect(84, 34, 12, 5);
		ctx.fillRect(84, 57, 12, 5);
	});
}
