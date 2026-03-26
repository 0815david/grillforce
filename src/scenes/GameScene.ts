import {
	createEnemyTextures,
	createParallaxTextures,
	createPlayerTextures,
	createProjectileTextures,
	createTileTextures,
} from "@/assets/PlaceholderAssets";
import { ParallaxBackground } from "@/background/ParallaxBackground";
import { DEPTH, ENEMY_IDS, HERO_IDS, SCENE_KEYS } from "@/config/constants";
import type { HeroId } from "@/config/constants";
import { EntityManager } from "@/entities/EntityManager";
import { Player } from "@/entities/Player";
import {
	COMPONENT_TYPES,
	createAIComponent,
	createHealthComponent,
	createHeroComponent,
	createMovementComponent,
	createWeaponComponent,
} from "@/entities/components/index";
import type { AIComponent, HealthComponent, HeroComponent } from "@/entities/components/index";
import { getEnemyDefinition } from "@/entities/enemies/index";
import type { EnemyDefinition } from "@/entities/enemies/index";
import { getHeroDefinition } from "@/entities/heroes/index";
import { AISystem } from "@/entities/systems/AISystem";
import { HEALTH_EVENTS, HealthSystem } from "@/entities/systems/HealthSystem";
import { ProjectilePool } from "@/entities/systems/ProjectilePool";
import { RESPAWN_EVENTS, RespawnSystem } from "@/entities/systems/RespawnSystem";
import { WeaponSystem } from "@/entities/systems/WeaponSystem";
import { TOUCH_INPUT_EVENT } from "@/input/TouchControls";
import type { PlayerInput } from "@/input/TouchControls";
import Phaser from "phaser";

const LEVEL_WIDTH_TILES = 80;
const LEVEL_HEIGHT_TILES = 20;
const TILE = 16;

/** Map: entityId → Phaser-Sprite (für AI-System) */
type EnemySpriteMap = Map<number, Phaser.Types.Physics.Arcade.SpriteWithDynamicBody>;

/**
 * GameScene — Hauptspiel-Szene.
 *
 * M2-Erweiterungen:
 * - EntityManager (ECS-Basis)
 * - HealthSystem + WeaponSystem + AISystem + RespawnSystem
 * - ProjectilePool (Object-Pooling)
 * - 2 Gegnertypen: Würstchen-Zombie, Steak-Golem
 * - Helden-Wechsel bei Tod
 *
 * Kommuniziert mit UIScene NUR via Phaser EventEmitter.
 */
export class GameScene extends Phaser.Scene {
	// ─── Phaser-Objekte ───────────────────────────────────────────────────────
	private player!: Player;
	private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
	private keyA!: Phaser.Input.Keyboard.Key;
	private keyD!: Phaser.Input.Keyboard.Key;
	private keyW!: Phaser.Input.Keyboard.Key;
	private keyS!: Phaser.Input.Keyboard.Key;
	private staticGroup!: Phaser.Physics.Arcade.StaticGroup;
	private parallaxBg!: ParallaxBackground;

	// ─── ECS-Systeme ──────────────────────────────────────────────────────────
	private em!: EntityManager;
	private healthSystem!: HealthSystem;
	private weaponSystem!: WeaponSystem;
	private aiSystem!: AISystem;
	private respawnSystem!: RespawnSystem;

	// ─── Gegner-Sprite-Map ────────────────────────────────────────────────────
	private enemySprites: EnemySpriteMap = new Map();

	// ─── Spieler-Entity-ID ────────────────────────────────────────────────────
	private playerEntityId = -1;

	// ─── Spawn-Punkt ──────────────────────────────────────────────────────────
	private spawnX = 48;
	private spawnY = 0; // wird in create() gesetzt

	// ─── Touch-Input ──────────────────────────────────────────────────────────
	private touchInput: PlayerInput = {
		left: false,
		right: false,
		jump: false,
		duck: false,
		shoot: false,
	};

	// ─── UI ───────────────────────────────────────────────────────────────────
	private debugText!: Phaser.GameObjects.Text;
	private isGameOver = false;

	constructor() {
		super({ key: SCENE_KEYS.GAME });
	}

	public create(): void {
		const levelW = LEVEL_WIDTH_TILES * TILE;
		const levelH = LEVEL_HEIGHT_TILES * TILE;
		this.spawnY = levelH - 80;

		this.isGameOver = false;

		// Physik-World-Bounds
		this.physics.world.setBounds(0, 0, levelW, levelH);

		// Placeholder-Assets
		createTileTextures(this);
		createPlayerTextures(this);
		createEnemyTextures(this);
		createProjectileTextures(this);
		createParallaxTextures(this);

		// Parallax-Hintergrund (ersetzt einfarbiges Rechteck)
		this.parallaxBg = new ParallaxBackground(this, levelW, levelH);

		// Tilemap
		this.staticGroup = this.physics.add.staticGroup();
		this.buildLevel(levelW, levelH);

		// ECS-Systeme initialisieren
		this.em = new EntityManager();
		this.healthSystem = new HealthSystem(this.em, this.events);
		this.aiSystem = new AISystem(this.em, this.healthSystem, this.events);

		// Projektil-Pools (ein Pool pro Textur)
		const pools = new Map<string, ProjectilePool>([
			["projectile_grillmeister", new ProjectilePool(this, "projectile_grillmeister")],
			["projectile_enemy", new ProjectilePool(this, "projectile_enemy")],
			["projectile_smokey", new ProjectilePool(this, "projectile_smokey")],
			["projectile_vegan", new ProjectilePool(this, "projectile_vegan")],
			["projectile_baronin", new ProjectilePool(this, "projectile_baronin")],
		]);
		this.weaponSystem = new WeaponSystem(this.em, pools);

		// Respawn-System
		this.respawnSystem = new RespawnSystem(
			this.events,
			[HERO_IDS.GRILLMEISTER], // M2: nur Grillmeister verfügbar
			this.spawnX,
			this.spawnY,
		);

		// Spieler-Entity im ECS registrieren
		this.playerEntityId = this.createPlayerEntity(HERO_IDS.GRILLMEISTER);

		// Spieler-Sprite erstellen
		this.player = new Player(this, this.spawnX, this.spawnY);

		// Gegner spawnen
		this.spawnEnemies(levelW, levelH);

		// Kollisionen
		this.setupCollisions();

		// Kamera
		this.cameras.main.setBounds(0, 0, levelW, levelH);
		this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
		this.cameras.main.setZoom(2);

		// Touch-Input empfangen
		this.game.events.on(TOUCH_INPUT_EVENT, (input: PlayerInput) => {
			this.touchInput = input;
		});

		// Keyboard-Setup
		const keyboard = this.input.keyboard;
		if (keyboard !== null) {
			this.cursors = keyboard.createCursorKeys();
			this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
			this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
			this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
			this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
		}

		// ESC → Zurück zum Menü (via scene.events damit der Listener mit der Szene stirbt)
		this.input.keyboard?.on("keydown-ESC", this.goToMenu, this);

		// Health-Events
		this.events.on(HEALTH_EVENTS.DIED, ({ entityId }: { entityId: number }) => {
			if (entityId === this.playerEntityId) {
				this.onPlayerDied();
			} else {
				this.onEnemyDied(entityId);
			}
		});

		// Respawn-Events
		this.events.on(
			RESPAWN_EVENTS.HERO_SPAWNED,
			({ heroId, spawnX, spawnY }: { heroId: HeroId; spawnX: number; spawnY: number }) => {
				this.onHeroSpawned(heroId, spawnX, spawnY);
			},
		);
		this.events.on(RESPAWN_EVENTS.GAME_OVER, () => {
			this.onGameOver();
		});

		// Cleanup bei Shutdown
		this.events.once("shutdown", () => {
			this.input.keyboard?.off("keydown-ESC", this.goToMenu, this);
			this.game.events.off(TOUCH_INPUT_EVENT);
			this.parallaxBg.destroy();
			this.em.clear();
			this.enemySprites.clear();
		});

		// Debug-Text
		if (import.meta.env.DEV) {
			this.debugText = this.add
				.text(4, 4, "", {
					fontSize: "5px",
					color: "#ffffff",
					fontFamily: "monospace",
					stroke: "#000000",
					strokeThickness: 1,
				})
				.setScrollFactor(0)
				.setDepth(DEPTH.UI);
		}
	}

	public update(time: number, delta: number): void {
		if (this.isGameOver) {
			return;
		}

		// Input mergen (Keyboard + Touch)
		const kbLeft = this.cursors?.left.isDown || this.keyA?.isDown;
		const kbRight = this.cursors?.right.isDown || this.keyD?.isDown;
		const kbJump = this.cursors?.up.isDown || this.cursors?.space.isDown || this.keyW?.isDown;
		const kbDuck = this.cursors?.down.isDown || this.keyS?.isDown;
		const kbShoot = this.cursors?.shift.isDown;

		const mergedInput: PlayerInput = {
			left: this.touchInput.left || kbLeft,
			right: this.touchInput.right || kbRight,
			jump: this.touchInput.jump || kbJump,
			duck: this.touchInput.duck || kbDuck,
			shoot: this.touchInput.shoot || kbShoot,
		};

		// Spieler-Movement
		this.player.update(mergedInput, delta);

		// Parallax updaten
		this.parallaxBg.update(this.cameras.main.scrollX);

		// Schießen
		if (mergedInput.shoot) {
			const heroEntity = this.em.get(this.playerEntityId);
			const facingRight = !this.player.sprite.flipX;
			const heroId =
				heroEntity?.getComponent<HeroComponent>(COMPONENT_TYPES.HERO)?.heroId ??
				HERO_IDS.GRILLMEISTER;
			const heroDef = getHeroDefinition(heroId);

			this.weaponSystem.tryFire(
				this.playerEntityId,
				this.player.sprite.x + (facingRight ? 16 : -16),
				this.player.sprite.y,
				facingRight ? 1 : -1,
				0,
				heroDef.textureProjectile,
				time,
			);
		}

		// Systeme updaten
		this.healthSystem.update(delta);
		this.weaponSystem.update();
		this.aiSystem.update(
			this.enemySprites,
			this.player.sprite.x,
			this.player.sprite.y,
			this.playerEntityId,
			time,
		);

		// Debug
		if (import.meta.env.DEV && this.debugText !== undefined) {
			const health = this.em.getComponent<HealthComponent>(
				this.playerEntityId,
				COMPONENT_TYPES.HEALTH,
			);
			const heroes = this.respawnSystem.getRemainingCount();
			this.debugText.setText(
				`M2 — ECS + KI + Projektile\nHP: ${health?.hp ?? "?"}/${health?.maxHp ?? "?"} | Helden: ${heroes}\nESC = Menü | SHIFT/Shoot = Feuern`,
			);
		}
	}

	// ─── Entity-Factories ─────────────────────────────────────────────────────

	private createPlayerEntity(heroId: HeroId): number {
		const def = getHeroDefinition(heroId);
		const entity = this.em.create();
		entity
			.addComponent(createHealthComponent(def.maxHp))
			.addComponent(createWeaponComponent(def.primaryDamage, def.primaryFireRate))
			.addComponent(createMovementComponent(def.speed, def.jumpVelocity))
			.addComponent(createHeroComponent(heroId, def.specialCooldownMs));
		return entity.id;
	}

	private spawnEnemy(def: EnemyDefinition, x: number, y: number): number {
		const entity = this.em.create();
		entity
			.addComponent(createHealthComponent(def.maxHp))
			.addComponent(createMovementComponent(def.speed, -300))
			.addComponent(
				createAIComponent(
					def.aggroRange,
					def.attackRange,
					x,
					def.patrolRadius,
					def.attackCooldownMs,
				),
			);

		if (def.isRanged) {
			entity.addComponent(createWeaponComponent(def.attackDamage, 1));
		}

		// Phaser-Sprite erstellen
		const sprite = this.physics.add.sprite(x, y, def.textureKey);
		sprite.setDepth(DEPTH.ENEMIES);
		sprite.setCollideWorldBounds(true);
		sprite.body.setSize(12, 14);
		sprite.body.setOffset(2, 2);

		// Kollision mit Boden
		this.physics.add.collider(sprite, this.staticGroup);

		this.enemySprites.set(entity.id, sprite);
		return entity.id;
	}

	private spawnEnemies(_levelW: number, levelH: number): void {
		const groundY = levelH - TILE * 2 - 8;

		// Würstchen-Zombies (Nahkampf)
		const zombieDef = getEnemyDefinition(ENEMY_IDS.WUERSTCHEN_ZOMBIE);
		const zombiePositions = [160, 320, 480, 640, 800];
		for (const x of zombiePositions) {
			this.spawnEnemy(zombieDef, x, groundY);
		}

		// Steak-Golems (Tank, Nahkampf)
		const golemDef = getEnemyDefinition(ENEMY_IDS.STEAK_GOLEM);
		const golemPositions = [400, 700, 1000];
		for (const x of golemPositions) {
			this.spawnEnemy(golemDef, x, groundY);
		}
	}

	// ─── Kollisions-Setup ─────────────────────────────────────────────────────

	private setupCollisions(): void {
		// Spieler ↔ Boden/Plattformen
		this.physics.add.collider(this.player.sprite, this.staticGroup);

		// Projektile ↔ Boden/Plattformen
		for (const pool of this.weaponSystem.getAllPools().values()) {
			this.physics.add.collider(pool.getGroup(), this.staticGroup, (projObj) => {
				const proj = projObj as Phaser.Physics.Arcade.Image;
				if (proj.active) {
					pool.recycle(proj);
				}
			});
		}

		// Spieler-Projektile ↔ Gegner
		const playerPool = this.weaponSystem.getPool("projectile_grillmeister");
		if (playerPool !== undefined) {
			for (const [enemyId, enemySprite] of this.enemySprites) {
				this.physics.add.overlap(playerPool.getGroup(), enemySprite, (projObj) => {
					const proj = projObj as Phaser.Physics.Arcade.Image;
					if (!proj.active) {
						return;
					}
					const data = playerPool.getData(proj);
					if (data === undefined || data.ownerId === enemyId) {
						return;
					}
					const ai = this.em.get(enemyId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
					if (ai?.state === "dead") {
						return;
					}
					this.healthSystem.applyDamage(enemyId, data.damage);
					playerPool.recycle(proj);
				});
			}
		}

		// Gegner-Projektile ↔ Spieler
		const enemyPool = this.weaponSystem.getPool("projectile_enemy");
		if (enemyPool !== undefined) {
			this.physics.add.overlap(enemyPool.getGroup(), this.player.sprite, (projObj) => {
				const proj = projObj as Phaser.Physics.Arcade.Image;
				if (!proj.active) {
					return;
				}
				const data = enemyPool.getData(proj);
				if (data === undefined) {
					return;
				}
				this.healthSystem.applyDamage(this.playerEntityId, data.damage);
				enemyPool.recycle(proj);
			});
		}
	}

	// ─── Event-Handler ────────────────────────────────────────────────────────

	private onPlayerDied(): void {
		// Kurze Tode-Animation (Sprite blinkt) dann Respawn
		this.player.sprite.setAlpha(0.3);
		this.time.delayedCall(500, () => {
			this.player.sprite.setAlpha(1);
			this.respawnSystem.onCurrentHeroDied();
		});
	}

	private onEnemyDied(enemyId: number): void {
		const sprite = this.enemySprites.get(enemyId);
		if (sprite === undefined) {
			return;
		}
		// Tod-Animation: kurz blinken dann verschwinden
		sprite.setTint(0xff0000);
		this.time.delayedCall(200, () => {
			sprite.destroy();
			this.enemySprites.delete(enemyId);
			this.em.destroy(enemyId);
		});
	}

	private onHeroSpawned(heroId: HeroId, spawnX: number, spawnY: number): void {
		// Alten Entity aufräumen, neuen erstellen
		this.em.destroy(this.playerEntityId);
		this.playerEntityId = this.createPlayerEntity(heroId);

		// Spieler-Sprite zurücksetzen
		this.player.sprite.setPosition(spawnX, spawnY);
		this.player.sprite.setVelocity(0, 0);
		this.player.sprite.setAlpha(1);

		// HP aus neuer Entity lesen und vollständig heilen (neuer Held = volle HP)
		const health = this.em.getComponent<HealthComponent>(
			this.playerEntityId,
			COMPONENT_TYPES.HEALTH,
		);
		if (health !== undefined) {
			health.hp = health.maxHp;
			health.invincible = false;
			health.invincibilityFrames = 0;
		}
	}

	private onGameOver(): void {
		this.isGameOver = true;
		this.cameras.main.flash(500, 200, 0, 0);

		this.time.delayedCall(1500, () => {
			this.goToMenu();
		});
	}

	private goToMenu(): void {
		this.scene.stop(SCENE_KEYS.UI);
		this.scene.start(SCENE_KEYS.MENU);
	}

	// ─── Level-Builder ────────────────────────────────────────────────────────

	private buildLevel(levelW: number, levelH: number): void {
		for (let x = 0; x < levelW; x += TILE) {
			this.addTile(x, levelH - TILE, "tile_ground");
			this.addTile(x, levelH - TILE * 2, "tile_ground");
		}

		for (let y = levelH - TILE * 10; y < levelH; y += TILE) {
			this.addTile(0, y, "tile_ground");
			this.addTile(levelW - TILE, y, "tile_ground");
		}

		const platforms: Array<{ x: number; y: number; w: number }> = [
			{ x: 5, y: 15, w: 4 },
			{ x: 10, y: 13, w: 3 },
			{ x: 14, y: 11, w: 5 },
			{ x: 20, y: 14, w: 3 },
			{ x: 24, y: 12, w: 4 },
			{ x: 29, y: 10, w: 3 },
			{ x: 33, y: 13, w: 4 },
			{ x: 38, y: 11, w: 3 },
			{ x: 42, y: 9, w: 5 },
			{ x: 48, y: 12, w: 3 },
			{ x: 52, y: 14, w: 4 },
			{ x: 57, y: 11, w: 3 },
			{ x: 61, y: 13, w: 5 },
			{ x: 67, y: 10, w: 4 },
			{ x: 72, y: 12, w: 3 },
			{ x: 15, y: 8, w: 3 },
			{ x: 35, y: 7, w: 4 },
			{ x: 55, y: 8, w: 3 },
		];

		for (const p of platforms) {
			for (let i = 0; i < p.w; i++) {
				this.addTile((p.x + i) * TILE, p.y * TILE, "tile_platform");
			}
		}
	}

	private addTile(x: number, y: number, textureKey: string): void {
		const tile = this.staticGroup.create(x, y, textureKey) as Phaser.Physics.Arcade.Image;
		tile.setOrigin(0, 0);
		tile.setDepth(DEPTH.TILES);
		tile.refreshBody();
	}
}
