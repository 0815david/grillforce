import {
	createCheckpointTextures,
	createEnemyTextures,
	createParallaxTextures,
	createPlayerTextures,
	createProjectileTextures,
	createTileTextures,
} from "@/assets/PlaceholderAssets";
import { ParallaxBackground } from "@/background/ParallaxBackground";
import {
	DEPTH,
	ENEMY_IDS,
	HERO_IDS,
	SCENE_KEYS,
	SPRITE_SCALE,
	UI_EVENTS,
} from "@/config/constants";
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
import type { HasLineOfSightFn, HasTileBelowFn } from "@/entities/systems/AISystem";
import { CheckpointSystem } from "@/entities/systems/CheckpointSystem";
import type { CheckpointData } from "@/entities/systems/CheckpointSystem";
import { HEALTH_EVENTS, HealthSystem } from "@/entities/systems/HealthSystem";
import { LevelCompletionSystem } from "@/entities/systems/LevelCompletionSystem";
import { ProjectilePool } from "@/entities/systems/ProjectilePool";
import { RESPAWN_EVENTS, RespawnSystem } from "@/entities/systems/RespawnSystem";
import { WeaponSystem } from "@/entities/systems/WeaponSystem";
import { TOUCH_INPUT_EVENT } from "@/input/TouchControls";
import type { PlayerInput } from "@/input/TouchControls";
import { SaveManager } from "@/save/SaveManager";
import { EnemyHealthBar } from "@/ui/EnemyHealthBar";
import Phaser from "phaser";

const LEVEL_HEIGHT_TILES = 20;
const TILE = 16;

/** Level-Konfiguration */
interface LevelConfig {
	id: string;
	tilemapKey: string;
	widthTiles: number;
}

const LEVEL_CONFIGS: Record<string, LevelConfig> = {
	level1: { id: "level1", tilemapKey: "level1", widthTiles: 200 },
	level2: { id: "level2", tilemapKey: "level2", widthTiles: 250 },
	level3: { id: "level3", tilemapKey: "level3", widthTiles: 300 },
};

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
	constructor() {
		super({ key: SCENE_KEYS.GAME });
	}

	// ─── Level-Konfiguration ──────────────────────────────────────────────────
	private levelConfig: LevelConfig = LEVEL_CONFIGS.level1 ?? {
		id: "level1",
		tilemapKey: "level1",
		widthTiles: 200,
	};

	// ─── Phaser-Objekte ───────────────────────────────────────────────────────
	private player!: Player;
	private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
	private keyA!: Phaser.Input.Keyboard.Key;
	private keyD!: Phaser.Input.Keyboard.Key;
	private keyW!: Phaser.Input.Keyboard.Key;
	private keyS!: Phaser.Input.Keyboard.Key;
	private keyZ!: Phaser.Input.Keyboard.Key;
	private keyCtrl!: Phaser.Input.Keyboard.Key;
	private keyX!: Phaser.Input.Keyboard.Key;
	private keyP!: Phaser.Input.Keyboard.Key;
	private groundLayer: Phaser.Tilemaps.TilemapLayer | null = null;
	private platformLayer: Phaser.Tilemaps.TilemapLayer | null = null;
	private fallbackGroup: Phaser.Physics.Arcade.StaticGroup | null = null;
	private parallaxBg!: ParallaxBackground;

	// ─── ECS-Systeme ──────────────────────────────────────────────────────────
	private em!: EntityManager;
	private healthSystem!: HealthSystem;
	private weaponSystem!: WeaponSystem;
	private aiSystem!: AISystem;
	private respawnSystem!: RespawnSystem;
	private checkpointSystem!: CheckpointSystem;
	private levelCompletionSystem!: LevelCompletionSystem;

	// ─── Gegner-Sprite-Map ────────────────────────────────────────────────────
	private enemySprites: EnemySpriteMap = new Map();

	// ─── Gegner-Healthbars ────────────────────────────────────────────────────
	private enemyHealthBars: Map<number, EnemyHealthBar> = new Map();

	// ─── Gegner-Physics-Group (für Overlap-Registrierung) ────────────────────
	private enemyGroup!: Phaser.Physics.Arcade.Group;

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
		special: false,
	};

	// ─── UI ───────────────────────────────────────────────────────────────────
	private debugText!: Phaser.GameObjects.Text;
	private isGameOver = false;

	private onEscPressed = (): void => {
		this.goToMenu();
	};

	public init(data: { levelId?: string }): void {
		const id = data.levelId ?? "level1";
		this.levelConfig = LEVEL_CONFIGS[id] ??
			LEVEL_CONFIGS.level1 ?? {
				id: "level1",
				tilemapKey: "level1",
				widthTiles: 200,
			};
	}

	public create(): void {
		const levelW = this.levelConfig.widthTiles * TILE;
		const levelH = LEVEL_HEIGHT_TILES * TILE;
		this.spawnY = levelH - 100;

		this.isGameOver = false;

		// Physik-World-Bounds
		this.physics.world.setBounds(0, 0, levelW, levelH);

		// Placeholder-Assets (Sprites, Projektile, Parallax, Checkpoints — Tiles kommen aus Tilemap)
		createPlayerTextures(this);
		createEnemyTextures(this);
		createProjectileTextures(this);
		createParallaxTextures(this);
		createCheckpointTextures(this);

		// Parallax-Hintergrund
		this.parallaxBg = new ParallaxBackground(this, levelW, levelH);

		// Tiled-Tilemap aufbauen
		this.buildTiledLevel();

		// ECS-Systeme initialisieren
		this.em = new EntityManager();
		this.healthSystem = new HealthSystem(this.em, this.events);
		this.aiSystem = new AISystem(
			this.em,
			this.healthSystem,
			this.events,
			this.hasTileBelow,
			this.hasLineOfSight,
		);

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
		// M4: Smokey Joe ist jetzt im Roster — alle Helden starten unlocked bis das
		// Freischalt-System in M4 fertig verdrahtet ist.
		this.respawnSystem = new RespawnSystem(
			this.events,
			[HERO_IDS.GRILLMEISTER, HERO_IDS.SMOKEY_JOE],
			this.spawnX,
			this.spawnY,
		);

		// Spieler-Entity im ECS registrieren
		this.playerEntityId = this.createPlayerEntity(HERO_IDS.GRILLMEISTER);

		// Spieler-Sprite erstellen
		this.player = new Player(
			this,
			this.spawnX,
			this.spawnY,
			getHeroDefinition(HERO_IDS.GRILLMEISTER),
		);

		// Checkpoint-System initialisieren (lädt SaveState async, setzt Respawn-Punkt wenn nötig)
		this.checkpointSystem = new CheckpointSystem(
			this.levelConfig.id,
			(spawnX: number, spawnY: number) => {
				this.spawnX = spawnX;
				this.spawnY = spawnY;
				this.respawnSystem.setSpawnPoint(spawnX, spawnY);
			},
		);
		void this.spawnCheckpoints();

		// Level-Completion-System
		this.levelCompletionSystem = new LevelCompletionSystem(this.levelConfig.id, this.events);

		// Gegner spawnen
		this.enemyGroup = this.physics.add.group();
		this.spawnEnemies(levelW, levelH);

		// Kollisionen
		this.setupCollisions();
		this.setupLevelEndZone();

		// Kamera
		this.cameras.main.setBounds(0, 0, levelW, levelH);
		this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
		this.cameras.main.setZoom(1.5);

		// Initiale HP ans UI senden (UIScene ist bereits gestartet via MenuScene.launch)
		this.time.delayedCall(100, () => {
			const health = this.em.getComponent<HealthComponent>(
				this.playerEntityId,
				COMPONENT_TYPES.HEALTH,
			);
			this.events.emit(UI_EVENTS.HP_CHANGED, {
				entityId: this.playerEntityId,
				hp: health?.hp ?? 0,
				maxHp: health?.maxHp ?? 0,
			});
			this.events.emit(UI_EVENTS.HEROES_REMAINING, {
				count: this.respawnSystem.getRemainingCount(),
			});
		});

		// Touch-Input empfangen
		this.game.events.on(TOUCH_INPUT_EVENT, (input: PlayerInput) => {
			this.touchInput = input;
		});

		// Keyboard-Setup — Keys aus KEY_BINDINGS verdrahtet
		const keyboard = this.input.keyboard;
		if (keyboard !== null) {
			this.cursors = keyboard.createCursorKeys();
			// Bewegung
			this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
			this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
			this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
			this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
			// Angriff (Z + Ctrl als Alternative zu Shift)
			this.keyZ = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
			this.keyCtrl = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.CTRL);
			// Spezial (X)
			this.keyX = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
			// Pause (P als Alternative zu ESC)
			this.keyP = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
			this.keyP.on("down", this.onEscPressed);
		}

		// ESC → Zurück zum Menü (über Input-Manager, nicht keyboard plugin)
		this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on("down", this.onEscPressed);

		// Health-Events
		this.events.on(HEALTH_EVENTS.DIED, ({ entityId }: { entityId: number }) => {
			if (entityId === this.playerEntityId) {
				this.onPlayerDied();
			} else {
				this.onEnemyDied(entityId);
			}
		});

		this.events.on(
			HEALTH_EVENTS.DAMAGED,
			({ entityId, remainingHp }: { entityId: number; damage: number; remainingHp: number }) => {
				if (entityId === this.playerEntityId) {
					const health = this.em.getComponent<HealthComponent>(
						this.playerEntityId,
						COMPONENT_TYPES.HEALTH,
					);
					this.events.emit(UI_EVENTS.HP_CHANGED, {
						entityId,
						hp: remainingHp,
						maxHp: health?.maxHp ?? remainingHp,
					});
				}
			},
		);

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
			this.input.keyboard
				?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
				.off("down", this.onEscPressed);
			this.keyP?.off("down", this.onEscPressed);
			this.game.events.off(TOUCH_INPUT_EVENT);
			this.parallaxBg.destroy();
			for (const bar of this.enemyHealthBars.values()) {
				bar.destroy();
			}
			this.enemyHealthBars.clear();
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
		// Schießen: Shift (cursors) ODER Z ODER Ctrl
		const kbShoot = this.cursors?.shift.isDown || this.keyZ?.isDown || this.keyCtrl?.isDown;
		// Spezial: X
		const kbSpecial = this.keyX?.isDown;

		const mergedInput: PlayerInput = {
			left: this.touchInput.left || kbLeft,
			right: this.touchInput.right || kbRight,
			jump: this.touchInput.jump || kbJump,
			duck: this.touchInput.duck || kbDuck,
			shoot: this.touchInput.shoot || kbShoot,
			special: this.touchInput.special || kbSpecial,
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

			// 48px Sprites ohne Scale — Projektil-Spawn am Rand des Sprites (±24px).
			const projX = this.player.sprite.x + (facingRight ? 24 : -24);
			const projY = this.player.sprite.y;

			this.weaponSystem.tryFire(
				this.playerEntityId,
				projX,
				projY,
				facingRight ? 1 : -1,
				0,
				heroDef.textureProjectile,
				time,
			);
		}

		// Spezial-Attacke (X / Touch-SPEZ)
		if (mergedInput.special) {
			this.tryFireSpecial(time);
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
			this.weaponSystem.getAllPools(),
		);

		// Gegner-Healthbars updaten
		for (const [entityId, bar] of this.enemyHealthBars) {
			const health = this.em.getComponent<HealthComponent>(entityId, COMPONENT_TYPES.HEALTH);
			if (health !== undefined) {
				bar.update(health.hp, health.maxHp);
			}
		}

		// Debug
		if (import.meta.env.DEV && this.debugText !== undefined) {
			const health = this.em.getComponent<HealthComponent>(
				this.playerEntityId,
				COMPONENT_TYPES.HEALTH,
			);
			const heroes = this.respawnSystem.getRemainingCount();
			const hero = this.em.getComponent<HeroComponent>(this.playerEntityId, COMPONENT_TYPES.HERO);
			const specialCd =
				hero !== undefined
					? Math.max(
							0,
							Math.ceil((hero.specialCooldownMs - (this.time.now - hero.lastSpecialAt)) / 1000),
						)
					: 0;
			this.debugText.setText(
				`HP: ${health?.hp ?? "?"}/${health?.maxHp ?? "?"} | Helden: ${heroes}\nShift/Z/Ctrl = Feuern | X/SPEZ = Spezial (CD: ${specialCd}s)\nESC/P = Menü`,
			);
		}
	}

	// ─── Entity-Factories ─────────────────────────────────────────────────────

	private createPlayerEntity(heroId: HeroId): number {
		const def = getHeroDefinition(heroId);
		const entity = this.em.create();
		entity
			.addComponent(createHealthComponent(def.maxHp))
			.addComponent(
				createWeaponComponent(def.primaryDamage, def.primaryFireRate, def.primaryProjectileSpeed),
			)
			.addComponent(createMovementComponent(def.speed, def.jumpVelocity))
			.addComponent(createHeroComponent(heroId, def.specialCooldownMs));
		return entity.id;
	}

	/**
	 * Spezial-Attacke des aktuellen Helden auslösen.
	 *
	 * M4: Hero-spezifische Spezial-Logik:
	 * - Grillmeister: 3 Projektile (gerade + leicht diagonal) → Feuerball-Fächer
	 * - Smokey Joe: 5 Projektile breiter Fächer (Nebel-Bombe AoE)
	 * - Andere Helden: Fallback auf Standard-3er-Fächer
	 */
	private tryFireSpecial(time: number): void {
		const entity = this.em.get(this.playerEntityId);
		if (entity === undefined) {
			return;
		}
		const hero = entity.getComponent<HeroComponent>(COMPONENT_TYPES.HERO);
		if (hero === undefined) {
			return;
		}

		// Cooldown prüfen
		if (time - hero.lastSpecialAt < hero.specialCooldownMs) {
			return;
		}

		hero.lastSpecialAt = time;

		const heroDef = getHeroDefinition(hero.heroId);
		const facingRight = !this.player.sprite.flipX;
		const dir = facingRight ? 1 : -1;
		const projX = this.player.sprite.x + dir * 24;
		const projY = this.player.sprite.y;
		const texKey = heroDef.textureProjectile;

		// Hero-spezifische Spread-Winkel
		let spreadAngles: number[];
		if (hero.heroId === "smokey_joe") {
			// Nebel-Bombe: 5 Projektile, breiter Fächer — AoE-Feeling
			spreadAngles = [-0.6, -0.3, 0, 0.3, 0.6];
		} else {
			// Standard (Grillmeister & andere): 3 Projektile leicht diagonal
			spreadAngles = [0, -0.25, 0.25];
		}

		for (const vy of spreadAngles) {
			this.weaponSystem.tryFireImmediate(
				this.playerEntityId,
				projX,
				projY,
				dir,
				vy,
				texKey,
				heroDef.specialDamage,
			);
		}

		// Visuelles Feedback: kurzes Screen-Shake
		this.cameras.main.shake(80, 0.004);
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
		sprite.setScale(SPRITE_SCALE);
		// Hitbox im unskalierten Textur-Koordinatenraum (48px-Basis) — Phaser multipliziert intern mit SPRITE_SCALE.
		// ~80% der Textur → 38×40, zentriert: offset (5, 4)
		sprite.body.setSize(38, 40);
		sprite.body.setOffset(5, 4);

		// Kollision mit Boden
		if (this.groundLayer !== null) {
			this.physics.add.collider(sprite, this.groundLayer);
		}
		if (this.platformLayer !== null) {
			this.physics.add.collider(sprite, this.platformLayer);
		}

		this.enemySprites.set(entity.id, sprite);
		// Sprite in die Group aufnehmen & entityId speichern (für Group-Overlap-Callback)
		this.enemyGroup.add(sprite);
		sprite.setData("entityId", entity.id);

		// Healthbar über dem Gegner-Sprite
		this.enemyHealthBars.set(entity.id, new EnemyHealthBar(this, sprite));

		return entity.id;
	}

	private spawnEnemies(_levelW: number, _levelH: number): void {
		// Boden-Surface liegt auf Tile-Zeile 17 (0-basiert).
		// Nach Scale 0.25: y = 17 * 64 * 0.25 = 272px (Oberkante des Boden-Tiles).
		// Gegner haben 48px Sprites → Mittelpunkt muss 24px über Boden-Oberkante liegen.
		// groundY = 272 - 24 = 248px
		const GROUND_SURFACE_Y = (LEVEL_HEIGHT_TILES - 3) * TILE; // 17 * 16 = 272
		const ENEMY_HALF_H = 24; // 48px Sprite / 2
		const groundY = GROUND_SURFACE_Y - ENEMY_HALF_H; // 248px

		// Würstchen-Zombies (Nahkampf) — verteilt über das ganze Level
		// Gruben bei ca. x: 448-512, 880-928, 1280-1344, 1600-1648, 2000-2064, 2400-2480, 2752-2816
		const zombieDef = getEnemyDefinition(ENEMY_IDS.WUERSTCHEN_ZOMBIE);
		const zombiePositions = [
			160, 320, 560, 720, 960, 1120, 1400, 1680, 1900, 2200, 2500, 2800, 3000,
		];
		for (const x of zombiePositions) {
			this.spawnEnemy(zombieDef, x, groundY);
		}

		// Steak-Golems (Tank, Nahkampf) — seltener, als Mini-Bosse
		const golemDef = getEnemyDefinition(ENEMY_IDS.STEAK_GOLEM);
		const golemPositions = [640, 1200, 1760, 2400, 3100];
		for (const x of golemPositions) {
			this.spawnEnemy(golemDef, x, groundY);
		}
	}

	// ─── Checkpoint-Spawning ──────────────────────────────────────────────────

	/**
	 * Lädt den gespeicherten Checkpoint aus dem SaveState und spawnt alle
	 * Grillstations-Sprites. Async wegen SaveManager.load().
	 * Checkpoints stehen an strategischen Punkten in Level 1 (alle ~600px).
	 */
	private async spawnCheckpoints(): Promise<void> {
		const saveState = await SaveManager.getInstance().load();
		const savedCpId = saveState.progress.checkpoints.level1;

		const GROUND_Y = (LEVEL_HEIGHT_TILES - 3) * TILE; // 272px — Boden-Oberkante
		const CP_Y = GROUND_Y - 24; // Grillstation-Mittelpunkt 24px über Boden (48px Sprite)

		const checkpointDefs: CheckpointData[] = [
			{ id: "cp_1", spawnX: 600, spawnY: CP_Y },
			{ id: "cp_2", spawnX: 1200, spawnY: CP_Y },
			{ id: "cp_3", spawnX: 1900, spawnY: CP_Y },
			{ id: "cp_4", spawnX: 2600, spawnY: CP_Y },
		];

		for (const def of checkpointDefs) {
			const sprite = this.physics.add.staticSprite(def.spawnX, def.spawnY, "checkpoint", 0);
			sprite.setDepth(DEPTH.TILES + 1);
			sprite.body.setSize(36, 40);
			this.checkpointSystem.register(sprite, def, savedCpId ?? undefined);
		}

		// Collider erst nach dem Spawnen registrieren (Sprites existieren jetzt)
		this.setupCheckpointOverlaps();
	}

	/** Registriert Overlaps zwischen Spieler und allen Checkpoint-Sprites. */
	private setupCheckpointOverlaps(): void {
		for (const cpSprite of this.checkpointSystem.getSprites()) {
			this.physics.add.overlap(this.player.sprite, cpSprite, () => {
				const activated = this.checkpointSystem.activate(cpSprite);
				if (activated) {
					this.cameras.main.shake(150, 0.005);
				}
			});
		}
	}

	/** Unsichtbare Zone am Level-Ende — Overlap triggert Level-Abschluss. */
	private setupLevelEndZone(): void {
		const levelEndX = (this.levelConfig.widthTiles - 4) * TILE; // 4 Tiles vor Levelende
		const levelH = LEVEL_HEIGHT_TILES * TILE;

		// Unsichtbarer Static-Body als Trigger-Zone (volle Level-Höhe)
		const zone = this.add.zone(levelEndX, levelH / 2, TILE * 4, levelH);
		this.physics.world.enable(zone, Phaser.Physics.Arcade.STATIC_BODY);

		this.physics.add.overlap(this.player.sprite, zone, () => {
			this.levelCompletionSystem.complete();
		});
	}

	// ─── Kollisions-Setup ─────────────────────────────────────────────────────

	private setupCollisions(): void {
		const { groundLayer, platformLayer, fallbackGroup } = this;

		// Spieler ↔ Boden/Plattformen
		if (groundLayer !== null) {
			this.physics.add.collider(this.player.sprite, groundLayer);
		}
		if (platformLayer !== null) {
			this.physics.add.collider(this.player.sprite, platformLayer);
		}
		if (fallbackGroup !== null) {
			this.physics.add.collider(this.player.sprite, fallbackGroup);
		}

		// Projektile ↔ Boden/Plattformen
		for (const pool of this.weaponSystem.getAllPools().values()) {
			if (groundLayer !== null) {
				this.physics.add.collider(pool.getGroup(), groundLayer, (projObj) => {
					const proj = projObj as Phaser.Physics.Arcade.Image;
					if (proj.active) {
						pool.recycle(proj);
					}
				});
			}
			if (platformLayer !== null) {
				this.physics.add.collider(pool.getGroup(), platformLayer, (projObj) => {
					const proj = projObj as Phaser.Physics.Arcade.Image;
					if (proj.active) {
						pool.recycle(proj);
					}
				});
			}
			if (fallbackGroup !== null) {
				this.physics.add.collider(pool.getGroup(), fallbackGroup, (projObj) => {
					const proj = projObj as Phaser.Physics.Arcade.Image;
					if (proj.active) {
						pool.recycle(proj);
					}
				});
			}
		}

		// Gegner ↔ Fallback-Boden
		if (fallbackGroup !== null) {
			for (const sprite of this.enemySprites.values()) {
				this.physics.add.collider(sprite, fallbackGroup);
			}
		}

		// Spieler-Projektile ↔ Gegner
		// M4: Alle Spieler-Pools dynamisch registrieren — jeder Held hat seinen eigenen Pool.
		// Ausnahme: "projectile_enemy" ist gegnerischer Pool — niemals hier rein.
		const playerPoolKeys = [
			"projectile_grillmeister",
			"projectile_smokey",
			"projectile_vegan",
			"projectile_baronin",
		] as const;
		for (const poolKey of playerPoolKeys) {
			const pool = this.weaponSystem.getPool(poolKey);
			if (pool === undefined) {
				continue;
			}
			this.physics.add.overlap(pool.getGroup(), this.enemyGroup, (obj1, obj2) => {
				const proj = obj1 as Phaser.Physics.Arcade.Image;
				const enemySprite = obj2 as Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
				const enemyId = enemySprite.getData("entityId") as number;

				if (!proj.active) {
					return;
				}
				const data = pool.getData(proj);
				if (data === undefined) {
					return;
				}
				const ai = this.em.get(enemyId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
				if (ai?.state === "dead") {
					return;
				}

				if (import.meta.env.DEV) {
					// biome-ignore lint/suspicious/noConsole: Debug-Hit-Nachweis, wird vor Release entfernt
					console.log("[HIT] Projektil trifft Gegner", enemyId, "Pool:", poolKey);
				}
				pool.recycle(proj);
				this.healthSystem.applyDamage(enemyId, data.damage);
				this.flashEnemyHit(enemySprite);
			});
		}

		// Gegner-Projektile ↔ Spieler
		const enemyPool = this.weaponSystem.getPool("projectile_enemy");
		if (enemyPool !== undefined) {
			this.physics.add.overlap(enemyPool.getGroup(), this.player.sprite, (obj1, _obj2) => {
				const proj = obj1 as Phaser.Physics.Arcade.Image;
				if (!proj.active) {
					return;
				}
				const data = enemyPool.getData(proj);
				if (data === undefined) {
					return;
				}
				enemyPool.recycle(proj);
				this.healthSystem.applyDamage(this.playerEntityId, data.damage);
			});
		}

		// Nahkampf-Gegner ↔ Spieler (Körperkontakt-Schaden)
		// BroForce-Style: Berühren eines Gegners = Schaden, unabhängig vom AI-Angriffs-Cooldown.
		// WeaponComponent == Fernkämpfer → kein Kontaktschaden (die schießen).
		// Kein WeaponComponent → Nahkämpfer → Kontaktschaden bei Berührung.
		this.physics.add.overlap(this.enemyGroup, this.player.sprite, (_obj1, _obj2) => {
			const enemySprite = _obj1 as Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
			const enemyId = enemySprite.getData("entityId") as number;
			const ai = this.em.get(enemyId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
			if (ai?.state === "dead") {
				return;
			}
			// Nur Nahkämpfer (kein WeaponComponent) verursachen Kontaktschaden
			const weapon = this.em.get(enemyId)?.getComponent(COMPONENT_TYPES.WEAPON);
			if (weapon !== undefined) {
				return;
			}
			// Invincibility-Frames verhindern Spam — applyDamage blockt intern wenn invincible
			this.healthSystem.applyDamage(this.playerEntityId, 10, 600);
		});
	}

	// ─── Event-Handler ────────────────────────────────────────────────────────

	private onPlayerDied(): void {
		// Tod für Level-Completion tracken
		this.levelCompletionSystem.registerDeath();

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
		// Kill für Level-Completion tracken
		this.levelCompletionSystem.registerKill();

		// Healthbar sofort entfernen
		this.enemyHealthBars.get(enemyId)?.destroy();
		this.enemyHealthBars.delete(enemyId);

		// Tod-Animation: kurz blinken dann verschwinden
		sprite.setTint(0xff0000);
		this.time.delayedCall(200, () => {
			sprite.destroy();
			this.enemySprites.delete(enemyId);
			this.em.destroy(enemyId);
		});
	}

	/** Kurzer weißer Blitz auf einem Gegner-Sprite als Treffer-Feedback. */
	private flashEnemyHit(sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void {
		sprite.setTint(0xffffff);
		this.time.delayedCall(80, () => {
			// Sprite könnte inzwischen zerstört sein (Tod)
			if (sprite.active) {
				sprite.clearTint();
			}
		});
	}

	private onHeroSpawned(heroId: HeroId, spawnX: number, spawnY: number): void {
		// Alten Entity aufräumen, neuen erstellen
		this.em.destroy(this.playerEntityId);
		this.playerEntityId = this.createPlayerEntity(heroId);

		// Spieler-Sprite zurücksetzen + Held-Textur wechseln
		this.player.sprite.setPosition(spawnX, spawnY);
		this.player.sprite.setVelocity(0, 0);
		this.player.sprite.setAlpha(1);
		// M4: Hero-spezifische Animationen aktivieren
		this.player.switchHero(this, getHeroDefinition(heroId));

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

		// UI informieren
		this.events.emit(UI_EVENTS.HP_CHANGED, {
			entityId: this.playerEntityId,
			hp: health?.hp ?? 0,
			maxHp: health?.maxHp ?? 0,
		});
		this.events.emit(UI_EVENTS.HEROES_REMAINING, {
			count: this.respawnSystem.getRemainingCount(),
		});
		this.events.emit(UI_EVENTS.HERO_CHANGED, { heroId });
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

	// ─── Abgrund-Sensor ───────────────────────────────────────────────────────

	/**
	 * Prüft ob an (worldX, worldY) ein Boden-Tile vorhanden ist.
	 * Wird vom AISystem als Callback für die Abgrund-Erkennung genutzt.
	 * Funktioniert mit Tiled-Layer und Fallback-StaticGroup.
	 */
	private readonly hasTileBelow: HasTileBelowFn = (worldX: number, worldY: number): boolean => {
		// Tiled-Layer: getTileAtWorldXY gibt null zurück wenn kein Tile vorhanden
		if (this.groundLayer !== null) {
			const tile = this.groundLayer.getTileAtWorldXY(worldX, worldY);
			if (tile !== null) {
				return true;
			}
		}
		if (this.platformLayer !== null) {
			const tile = this.platformLayer.getTileAtWorldXY(worldX, worldY);
			if (tile !== null) {
				return true;
			}
		}
		// Fallback: StaticGroup — keine einfache Tile-Abfrage möglich,
		// aber im Fallback-Level gibt es keine Gruben → immer true
		if (this.fallbackGroup !== null) {
			return true;
		}
		return false;
	};

	/**
	 * Sichtlinien-Prüfung — diskrete Schritte entlang der Verbindungslinie.
	 * Gibt false zurück sobald ein Boden-Tile die Linie schneidet.
	 * Schrittweite: 8px (halbe Tile-Breite) — Präzision vs. Performance.
	 */
	private readonly hasLineOfSight: HasLineOfSightFn = (
		fromX: number,
		fromY: number,
		toX: number,
		toY: number,
	): boolean => {
		const dx = toX - fromX;
		const dy = toY - fromY;
		const dist = Math.sqrt(dx * dx + dy * dy);
		if (dist < 1) {
			return true;
		}
		const STEP = 8;
		const steps = Math.ceil(dist / STEP);
		const stepX = dx / steps;
		const stepY = dy / steps;

		for (let i = 1; i < steps; i++) {
			const px = fromX + stepX * i;
			const py = fromY + stepY * i;
			if (this.groundLayer?.getTileAtWorldXY(px, py) !== null && this.groundLayer !== null) {
				return false;
			}
			if (this.platformLayer?.getTileAtWorldXY(px, py) !== null && this.platformLayer !== null) {
				return false;
			}
		}
		return true;
	};

	// ─── Level-Builder ────────────────────────────────────────────────────────

	/**
	 * Baut das Level aus einer Tiled-JSON-Tilemap auf.
	 * Das Kenney-Tileset hat 64×64px Tiles — wir skalieren den Layer auf 0.25,
	 * damit alles im 16×16px-Grid bleibt (Tile-Size × 0.25 = 16px).
	 * Bei Fehler: Fallback auf code-generierte StaticGroup.
	 */
	private buildTiledLevel(): void {
		const TILE_SCALE = 0.25; // 64px → 16px
		// Prüfen ob Assets überhaupt geladen wurden
		const textureExists = this.textures.exists("kenney-platformer-tiles");
		const tilemapKey = this.levelConfig.tilemapKey;
		const tilemapExists = this.cache.tilemap.exists(tilemapKey);

		if (!(tilemapExists && textureExists)) {
			this.buildLevelFallback();
			return;
		}

		const map = this.make.tilemap({ key: tilemapKey });

		const tileset = map.addTilesetImage(
			"kenney-platformer-tiles",
			"kenney-platformer-tiles",
			64,
			64,
			0,
			1, // margin=0, spacing=1
		);

		if (tileset === null) {
			this.buildLevelFallback();
			return;
		}

		// Ground-Layer (Boden + Wände)
		const groundLayer = map.createLayer("ground", tileset, 0, 0);
		if (groundLayer === null) {
			this.buildLevelFallback();
			return;
		}
		groundLayer.setScale(TILE_SCALE);
		groundLayer.setDepth(DEPTH.TILES);
		groundLayer.setCollisionByExclusion([-1, 0]);
		this.groundLayer = groundLayer;

		// Platform-Layer (schwebende Plattformen)
		const platformLayer = map.createLayer("platforms", tileset, 0, 0);
		if (platformLayer === null) {
			return; // groundLayer ist schon gesetzt, zumindest Boden funktioniert
		}
		platformLayer.setScale(TILE_SCALE);
		platformLayer.setDepth(DEPTH.TILES);
		platformLayer.setCollisionByExclusion([-1, 0]);
		this.platformLayer = platformLayer;

		// Decoration-Layer (Props, BBQ-Deko — keine Kollision, nur visuell)
		// Phaser verwaltet den Layer intern — kein Klassenfeld nötig
		// TODO: Items sammelbar machen (M4+) — bis dahin Layer ausgeblendet
		const decorationLayer = map.createLayer("decoration", tileset, 0, 0);
		if (decorationLayer !== null) {
			decorationLayer.setScale(TILE_SCALE);
			decorationLayer.setDepth(DEPTH.TILES + 1);
			decorationLayer.setVisible(false); // Items noch nicht interaktiv
		}
	}

	/** Fallback: code-generiertes Level wenn Tilemap nicht ladbar */
	private buildLevelFallback(): void {
		const levelW = this.levelConfig.widthTiles * TILE;
		const levelH = LEVEL_HEIGHT_TILES * TILE;

		// Texturen nur erstellen wenn noch nicht vorhanden (Scene-Restart-Schutz)
		if (!this.textures.exists("tile_ground")) {
			createTileTextures(this);
		}
		const staticGroup = this.physics.add.staticGroup();

		// Boden: 2 Reihen am unteren Rand
		for (let x = 0; x < levelW; x += TILE) {
			for (let row = 0; row < 2; row++) {
				const tile = staticGroup.create(
					x,
					levelH - TILE * (row + 1),
					"tile_ground",
				) as Phaser.Physics.Arcade.Image;
				tile.setOrigin(0, 0).setDepth(DEPTH.TILES).refreshBody();
			}
		}

		// Wände links/rechts
		for (let y = levelH - TILE * 10; y < levelH; y += TILE) {
			for (const wallX of [0, levelW - TILE]) {
				const tile = staticGroup.create(wallX, y, "tile_ground") as Phaser.Physics.Arcade.Image;
				tile.setOrigin(0, 0).setDepth(DEPTH.TILES).refreshBody();
			}
		}

		// Plattformen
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
				const tile = staticGroup.create(
					(p.x + i) * TILE,
					p.y * TILE,
					"tile_platform",
				) as Phaser.Physics.Arcade.Image;
				tile.setOrigin(0, 0).setDepth(DEPTH.TILES).refreshBody();
			}
		}

		// StaticGroup merken — Kollisionen werden in setupCollisions() verbunden
		this.fallbackGroup = staticGroup;
	}
}
