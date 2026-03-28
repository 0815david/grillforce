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
import { ExplosiveBarrel } from "@/entities/ExplosiveBarrel";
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
import { BossSystem, createBossTextures } from "@/entities/systems/BossSystem";
import { CheckpointSystem } from "@/entities/systems/CheckpointSystem";
import type { CheckpointData } from "@/entities/systems/CheckpointSystem";
import { HEALTH_EVENTS, HealthSystem } from "@/entities/systems/HealthSystem";
import { LevelCompletionSystem } from "@/entities/systems/LevelCompletionSystem";
import { ProjectilePool } from "@/entities/systems/ProjectilePool";
import { RESPAWN_EVENTS, RespawnSystem } from "@/entities/systems/RespawnSystem";
import { WeaponSystem } from "@/entities/systems/WeaponSystem";
import { TOUCH_INPUT_EVENT } from "@/input/TouchControls";
import type { PlayerInput } from "@/input/TouchControls";
import { AudioManager, MUSIC_KEYS, SFX_KEYS } from "@/managers/AudioManager";
import { SaveManager } from "@/save/SaveManager";
import { EnemyHealthBar } from "@/ui/EnemyHealthBar";
import { HapticHelper } from "@/utils/HapticHelper";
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

	// ─── Explodierende Fässer ─────────────────────────────────────────────────
	private barrels: ExplosiveBarrel[] = [];

	// ─── Boss-System ──────────────────────────────────────────────────────────
	private bossSystem!: BossSystem;

	// ─── EnemyDefinition-Lookup (entityId → Definition für Sondermechaniken) ─
	private enemyDefinitionMap: Map<number, EnemyDefinition> = new Map();

	// ─── Spieler-Entity-ID ────────────────────────────────────────────────────
	private playerEntityId = -1;

	// ─── Spawn-Punkt ──────────────────────────────────────────────────────────
	private spawnX = 48;
	private spawnY = 0; // wird in create() gesetzt

	// ─── Aktiver Held (für HeroStats-Tracking) ────────────────────────────────
	private activeHeroId: HeroId = HERO_IDS.GRILLMEISTER;
	private heroSessionStartMs = 0; // Date.now() beim letzten Held-Spawn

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

	/** Verhindert update()-Aufrufe bevor initGame() nach dem async SaveState-Load fertig ist. */
	private isInitialized = false;

	/** Level-Höhe in Pixeln — wird in create() gesetzt, für Fall-Tod-Prüfung in update() gebraucht. */
	private levelH = 0;

	/** Verhindert mehrfaches Auslösen des Fall-Tods bevor der Respawn greift. */
	private isFallingToDeath = false;

	/** Tracking ob Spieler im letzten Frame am Boden war — für Sprung-SFX. */
	private wasOnGround = true;

	private onEscPressed = (): void => {
		this.openPause();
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
		this.levelH = LEVEL_HEIGHT_TILES * TILE;
		const levelH = this.levelH;
		this.spawnY = levelH - 100;

		this.isGameOver = false;
		this.isInitialized = false;

		// Physik-World-Bounds
		this.physics.world.setBounds(0, 0, levelW, levelH);

		// Placeholder-Assets (Sprites, Projektile, Parallax, Checkpoints — Tiles kommen aus Tilemap)
		createPlayerTextures(this);
		createEnemyTextures(this);
		createProjectileTextures(this);
		createParallaxTextures(this);
		createCheckpointTextures(this);
		createBossTextures(this);

		// Biene: 2-Frame-Flatter-Animation registrieren
		if (!this.anims.exists("anim_bee_fly")) {
			this.anims.create({
				key: "anim_bee_fly",
				frames: this.anims.generateFrameNumbers("enemy_bee", { start: 0, end: 1 }),
				frameRate: 8,
				repeat: -1,
			});
		}

		// Parallax-Hintergrund
		this.parallaxBg = new ParallaxBackground(this, levelW, levelH);

		// Tiled-Tilemap aufbauen
		this.buildTiledLevel();

		// SaveState laden → startHeroId + freigeschaltete Helden bestimmen
		void SaveManager.getInstance()
			.load()
			.then((state) => {
				const startHeroId = state.heroes.lastPlayedHero;
				const unlockedHeroes = state.heroes.unlockedHeroes;

				// AudioManager + HapticHelper mit Settings aus SaveState initialisieren
				void AudioManager.getInstance().init(this);
				HapticHelper.init(state.settings.hapticEnabled);

				this.initGame(startHeroId, unlockedHeroes, levelW, levelH);
				this.isInitialized = true;
			});
	}

	/**
	 * Initialisiert alle ECS-Systeme, Gegner, Kollisionen und Kamera.
	 * Wird nach dem async SaveState-Load aufgerufen damit startHeroId korrekt ist.
	 */
	private initGame(
		startHeroId: HeroId,
		unlockedHeroes: HeroId[],
		levelW: number,
		levelH: number,
	): void {
		// Aktiven Helden setzen und Session-Timer starten
		this.activeHeroId = startHeroId;
		this.heroSessionStartMs = Date.now();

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

		// Respawn-System — Roster auf freigeschaltete Helden aus SaveState begrenzen.
		// Mindestens startHeroId ist immer dabei (Grillmeister ist default-unlocked).
		const rosterHeroIds: HeroId[] =
			unlockedHeroes.length > 0 ? unlockedHeroes : [HERO_IDS.GRILLMEISTER];
		this.respawnSystem = new RespawnSystem(this.events, rosterHeroIds, this.spawnX, this.spawnY);

		// Spieler-Entity im ECS registrieren
		this.playerEntityId = this.createPlayerEntity(startHeroId);

		// Spieler-Sprite erstellen
		this.player = new Player(this, this.spawnX, this.spawnY, getHeroDefinition(startHeroId));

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
		this.spawnBarrels(levelW, levelH);

		// Fass-Overlaps ZUERST registrieren — vor Boden-Collidern in setupCollisions().
		// Phaser verarbeitet Collider/Overlap in Registrierungsreihenfolge.
		// Boden-Collider recycled Projektile → Fass-Overlap bekommt sonst proj.active=false.
		this.setupBarrelOverlaps();

		// Kollisionen (Boden, Gegner, Spieler)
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
					// SFX + Haptic + Screen-Shake bei Spieler-Treffer
					AudioManager.getInstance().playSfx(SFX_KEYS.HIT);
					HapticHelper.medium();
					this.cameras.main.shake(100, 0.005);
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

		// Boss-System initialisieren (level-abhängig)
		this.initBossSystem();

		// Level-Musik starten
		const musicKey =
			this.levelConfig.id === "level3"
				? MUSIC_KEYS.LEVEL2
				: this.levelConfig.id === "level2"
					? MUSIC_KEYS.LEVEL2
					: MUSIC_KEYS.LEVEL1;
		AudioManager.getInstance().playMusic(musicKey);

		// Cleanup bei Shutdown
		this.events.once("shutdown", () => {
			this.input.keyboard
				?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
				.off("down", this.onEscPressed);
			this.keyP?.off("down", this.onEscPressed);
			this.game.events.off(TOUCH_INPUT_EVENT);
			AudioManager.getInstance().stopMusic();
			this.parallaxBg.destroy();
			for (const bar of this.enemyHealthBars.values()) {
				bar.destroy();
			}
			this.enemyHealthBars.clear();
			this.bossSystem.destroy();
			this.em.clear();
			this.enemySprites.clear();
			this.enemyDefinitionMap.clear();
			this.barrels = [];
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
		if (!this.isInitialized || this.isGameOver) {
			return;
		}

		// Fall-Tod: Spieler fällt unter die Level-Unterkante → sofortiger Tod
		if (!this.isFallingToDeath && this.player.sprite.y > this.levelH + 32) {
			this.isFallingToDeath = true;
			this.healthSystem.applyDamage(this.playerEntityId, 9999, 0);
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

		// Sprung-SFX: Spieler hebt ab (war am Boden, ist jetzt in der Luft)
		const onGround = this.player.sprite.body.blocked.down;
		if (this.wasOnGround && !onGround && this.player.sprite.body.velocity.y < 0) {
			AudioManager.getInstance().playSfx(SFX_KEYS.JUMP);
		}
		this.wasOnGround = onGround;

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

			const fired = this.weaponSystem.tryFire(
				this.playerEntityId,
				projX,
				projY,
				facingRight ? 1 : -1,
				0,
				heroDef.textureProjectile,
				time,
			);
			if (fired) {
				AudioManager.getInstance().playSfx(SFX_KEYS.SHOOT);
			}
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
		this.bossSystem.update(time, this.player.sprite.x, this.player.sprite.y);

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
	 * - Vegane Bedrohung: Tofu-Schild — verlängerte Invincibility + visueller Schild-Ring
	 * - BBQ-Baronin: Rotisserie-Spin — Nahkampf-AoE 60px, goldene Lanze dreht sich 360°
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

		// ── Vegane Bedrohung: Tofu-Schild ────────────────────────────────────
		if (hero.heroId === "vegane_bedrohung") {
			this.activateTofuShield();
			return;
		}

		// ── BBQ-Baronin: Rotisserie-Spin ──────────────────────────────────────
		if (hero.heroId === "bbq_baronin") {
			this.activateRotisserieSpin();
			return;
		}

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

	/**
	 * Tofu-Schild — Spezial der Veganen Bedrohung.
	 *
	 * Setzt die Spieler-Entity für 3 Sekunden auf invincible und zeigt
	 * einen grünen Schild-Ring über dem Sprite. Tank-Stil: aushalten statt
	 * ausweichen.
	 *
	 * Dauer: 3000ms (kürzer als Cooldown von 8000ms — kein endloser Schild)
	 */
	private activateTofuShield(): void {
		const SHIELD_DURATION_MS = 3000;

		const health = this.em.getComponent<HealthComponent>(
			this.playerEntityId,
			COMPONENT_TYPES.HEALTH,
		);
		if (health === undefined) {
			return;
		}

		// Invincibility für Schild-Dauer setzen
		health.invincible = true;
		health.invincibilityFrames = SHIELD_DURATION_MS;

		// Grüner Tint auf dem Spieler-Sprite
		this.player.sprite.setTint(0x66bb6a);

		// Schild-Ring (Graphics-Objekt das dem Spieler folgt)
		const shieldRing = this.add.graphics();
		shieldRing.setDepth(DEPTH.UI - 1);
		this.drawShieldRing(shieldRing, 1.0);

		// Schild-Pulsation (tweens-basiert)
		this.tweens.add({
			targets: { t: 0 },
			t: 1,
			duration: SHIELD_DURATION_MS,
			onUpdate: (tween) => {
				const progress = tween.progress; // 0 → 1
				// Letzte 500ms: Schild blinkt (fade-out)
				const fadeStart = 1 - 500 / SHIELD_DURATION_MS;
				const alpha = progress > fadeStart ? 1 - (progress - fadeStart) / (1 - fadeStart) : 1.0;
				shieldRing.setPosition(this.player.sprite.x, this.player.sprite.y);
				shieldRing.clear();
				this.drawShieldRing(shieldRing, alpha);
			},
			onComplete: () => {
				shieldRing.destroy();
				// Tint entfernen wenn Sprite noch aktiv
				if (this.player.sprite.active) {
					this.player.sprite.clearTint();
				}
			},
		});

		// Kurzer Screen-Shake als Aktivierungs-Feedback
		this.cameras.main.shake(120, 0.006);
	}

	/**
	 * Rotisserie-Spin — Spezial der BBQ-Baronin.
	 *
	 * Drehangriff: Nahkampf-AoE in einem Radius von 60px um den Spieler.
	 * Trifft alle Gegner im Radius sofort für specialDamage.
	 * Visuell: Lanze rotiert einmal komplett um den Spieler (360°-Tween).
	 * Dauer: 500ms Spin-Animation + kurzes Invincibility-Fenster (400ms).
	 * BroForce-Feeling: laut, brutal, trifft alles drum herum.
	 */
	private activateRotisserieSpin(): void {
		const SPIN_RADIUS = 60;
		const SPIN_DURATION_MS = 500;
		const heroDef = getHeroDefinition(HERO_IDS.BBQ_BARONIN);
		const damage = heroDef.specialDamage;

		// Kurzes Invincibility-Fenster während des Spins
		const health = this.em.getComponent<HealthComponent>(
			this.playerEntityId,
			COMPONENT_TYPES.HEALTH,
		);
		if (health !== undefined) {
			health.invincible = true;
			health.invincibilityFrames = 400;
		}

		// Lanze-Grafik (Linie die um den Spieler rotiert)
		const lance = this.add.graphics();
		lance.setDepth(DEPTH.UI - 1);

		let angle = 0;
		const cx = this.player.sprite.x;
		const cy = this.player.sprite.y;

		this.tweens.add({
			targets: { t: 0 },
			t: 1,
			duration: SPIN_DURATION_MS,
			ease: "Sine.easeInOut",
			onUpdate: (tween) => {
				angle = tween.progress * Math.PI * 2;
				lance.setPosition(this.player.sprite.x, this.player.sprite.y);
				lance.clear();
				// Lanze: goldene Linie die um den Ursprung rotiert
				const tipX = Math.cos(angle) * SPIN_RADIUS;
				const tipY = Math.sin(angle) * SPIN_RADIUS;
				lance.lineStyle(4, 0xffd54f, 0.95);
				lance.beginPath();
				lance.moveTo(0, 0);
				lance.lineTo(tipX, tipY);
				lance.strokePath();
				// Glühen-Ring
				lance.lineStyle(2, 0xffcc02, 0.35);
				lance.strokeCircle(0, 0, SPIN_RADIUS * 0.6);
			},
			onComplete: () => {
				lance.destroy();
				// Tint-Reset
				if (this.player.sprite.active) {
					this.player.sprite.clearTint();
				}
			},
		});

		// Baronin während des Spins golden tönen
		this.player.sprite.setTint(0xffd54f);

		// AoE-Schaden — alle Gegner im Spin-Radius treffen
		const radiusSq = SPIN_RADIUS * SPIN_RADIUS;
		for (const [entityId, sprite] of this.enemySprites) {
			const dx = sprite.x - cx;
			const dy = sprite.y - cy;
			if (dx * dx + dy * dy <= radiusSq) {
				const ai = this.em.get(entityId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
				if (ai?.state !== "dead") {
					this.healthSystem.applyDamage(entityId, damage, 0);
					this.flashEnemyHit(sprite);
				}
			}
		}

		// Screen-Shake + Kamera-Flash als Aktivierungsfeedback
		this.cameras.main.shake(200, 0.008);
		this.cameras.main.flash(80, 255, 213, 79);
	}

	/** Zeichnet den Schild-Ring auf das Graphics-Objekt (zentriert auf 0,0). */
	private drawShieldRing(g: Phaser.GameObjects.Graphics, alpha: number): void {
		g.lineStyle(3, 0x66bb6a, alpha * 0.9);
		g.strokeCircle(0, 0, 28);
		g.lineStyle(1.5, 0xc8e6c9, alpha * 0.5);
		g.strokeCircle(0, 0, 32);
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
					def.isFlying,
					y,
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

		if (def.isFlying) {
			// Fliegende Gegner ignorieren Gravitation und brauchen keine Boden-Kollider
			sprite.body.setAllowGravity(false);
		} else {
			// Kollision mit Boden nur für bodengebundene Gegner
			if (this.groundLayer !== null) {
				this.physics.add.collider(sprite, this.groundLayer);
			}
			if (this.platformLayer !== null) {
				this.physics.add.collider(sprite, this.platformLayer);
			}
		}

		this.enemySprites.set(entity.id, sprite);
		// Sprite in die Group aufnehmen & entityId speichern (für Group-Overlap-Callback)
		this.enemyGroup.add(sprite);
		sprite.setData("entityId", entity.id);

		// Definition speichern für Sondermechaniken (Schildblock, Kamikaze)
		this.enemyDefinitionMap.set(entity.id, def);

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

		// Bienen (fliegend) — schweben ~120px über dem Boden, nervige Aerial-Gegner
		const BEE_Y = GROUND_SURFACE_Y - 120;
		const beeDef = getEnemyDefinition(ENEMY_IDS.BEE);
		const beePositions = [400, 750, 1100, 1500, 1850, 2300, 2700];
		for (const x of beePositions) {
			const entityId = this.spawnEnemy(beeDef, x, BEE_Y);
			const sprite = this.enemySprites.get(entityId);
			if (sprite !== undefined) {
				// Hinter Plattformen fliegen (Tiles sind auf DEPTH.TILES = 10)
				sprite.setDepth(DEPTH.TILES - 1);
				sprite.play("anim_bee_fly");
				// Hitbox schmaler als Standard — Biene ist ~12px breit nach Scale
				sprite.body.setSize(22, 28);
				sprite.body.setOffset(13, 10);
			}
		}

		// Grillmeister-Rivals (Fernkampf) — schießen auf den Spieler, weichen aus
		// Strategisch platziert: nach Golem-Gruppen, so dass der Spieler unter Kreuzfeuer gerät
		const rivalDef = getEnemyDefinition(ENEMY_IDS.GRILL_RIVAL);
		const rivalPositions = [880, 1520, 2080, 2720];
		for (const x of rivalPositions) {
			this.spawnEnemy(rivalDef, x, groundY);
		}

		// Chicken-Bomber (Kamikaze) — rennen auf den Spieler zu und explodieren beim Tod
		// Schnell, wenig HP — Spieler muss schnell reagieren
		const bomberDef = getEnemyDefinition(ENEMY_IDS.CHICKEN_BOMBER);
		const bomberPositions = [500, 1050, 1700, 2300, 2950];
		for (const x of bomberPositions) {
			this.spawnEnemy(bomberDef, x, groundY);
		}

		// Kebab-Drohnen (fliegend, Fernkampf) — höher als Bienen, schießen herunter
		const DRONE_Y = GROUND_SURFACE_Y - 96;
		const droneDef = getEnemyDefinition(ENEMY_IDS.KEBAB_DRONE);
		const dronePositions = [600, 1300, 1950, 2600];
		for (const x of dronePositions) {
			const entityId = this.spawnEnemy(droneDef, x, DRONE_Y);
			const sprite = this.enemySprites.get(entityId);
			if (sprite !== undefined) {
				sprite.setDepth(DEPTH.TILES - 1);
				// Drohnen: kompaktere Hitbox
				sprite.body.setSize(28, 24);
				sprite.body.setOffset(10, 12);
			}
		}
	}

	/**
	 * Spawnt explodierende Fässer an strategischen Punkten.
	 * Fässer stehen auf dem Boden, zwischen Gegnern — als taktisches Element.
	 * Spieler können sie mit Projektilen zur Explosion bringen.
	 */
	private spawnBarrels(_levelW: number, _levelH: number): void {
		const GROUND_SURFACE_Y = (LEVEL_HEIGHT_TILES - 3) * TILE;
		const BARREL_HALF_H = 24;
		const groundY = GROUND_SURFACE_Y - BARREL_HALF_H;

		// Fässer verteilt — bewusst nahe an Gegner-Gruppen für Chain-Reaktion-Potential
		const barrelPositions = [240, 480, 840, 1050, 1550, 1820, 2100, 2650, 2900];
		for (const x of barrelPositions) {
			const barrel = new ExplosiveBarrel(this, x, groundY);
			this.barrels.push(barrel);

			// Kollision mit Boden damit es nicht durch fällt
			if (this.groundLayer !== null) {
				this.physics.add.collider(barrel.sprite, this.groundLayer);
			}
			if (this.platformLayer !== null) {
				this.physics.add.collider(barrel.sprite, this.platformLayer);
			}
		}
	}

	/**
	 * Registriert Spieler-Projektil ↔ Fass Overlaps.
	 *
	 * MUSS vor setupCollisions() aufgerufen werden!
	 * Phaser verarbeitet Collider/Overlap in Registrierungsreihenfolge.
	 * Der Boden-Collider in setupCollisions() recycled Projektile beim Bodentreffer —
	 * Fässer stehen auf dem Boden, also würde das Projektil sonst schon recycled sein
	 * bevor der Fass-Overlap feuert.
	 */
	private setupBarrelOverlaps(): void {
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
			for (const barrel of this.barrels) {
				this.physics.add.overlap(pool.getGroup(), barrel.sprite, (obj1) => {
					const proj = obj1 as Phaser.Physics.Arcade.Image;
					if (!proj.active || barrel.isExploded()) {
						return;
					}
					const data = pool.getData(proj);
					if (data === undefined) {
						return;
					}
					pool.recycle(proj);
					barrel.takeDamage(data.damage, (bx, by, br, bd) => {
						this.onBarrelExplosion(bx, by, br, bd);
					});
				});
			}
		}
	}

	/**
	 * AoE-Explosion eines Fasses — prüft alle Gegner und Spieler im Radius.
	 * Wird als Callback von ExplosiveBarrel.explode() aufgerufen.
	 */
	private onBarrelExplosion(cx: number, cy: number, radius: number, damage: number): void {
		const radiusSq = radius * radius;

		// Explosion SFX + Haptic
		AudioManager.getInstance().playSfx(SFX_KEYS.EXPLOSION);
		HapticHelper.heavy();

		// Gegner im Radius treffen
		for (const [entityId, sprite] of this.enemySprites) {
			const dx = sprite.x - cx;
			const dy = sprite.y - cy;
			if (dx * dx + dy * dy <= radiusSq) {
				const ai = this.em.get(entityId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
				if (ai?.state !== "dead") {
					this.healthSystem.applyDamage(entityId, damage, 0);
					this.flashEnemyHit(sprite);
				}
			}
		}

		// Spieler im Radius treffen (wenn nicht invincible)
		const pdx = this.player.sprite.x - cx;
		const pdy = this.player.sprite.y - cy;
		if (pdx * pdx + pdy * pdy <= radiusSq) {
			this.healthSystem.applyDamage(this.playerEntityId, damage, 800);
		}

		// Chain-Reaktion: andere Fässer im Radius ebenfalls zünden
		for (const barrel of this.barrels) {
			if (barrel.isExploded()) {
				continue;
			}
			const bdx = barrel.sprite.x - cx;
			const bdy = barrel.sprite.y - cy;
			if (bdx * bdx + bdy * bdy <= radiusSq) {
				// Verzögert zünden für gestaffelten Effekt
				this.time.delayedCall(150, () => {
					barrel.takeDamage(999, (bx, by, br, bd) => {
						this.onBarrelExplosion(bx, by, br, bd);
					});
				});
			}
		}
	}

	// ─── Boss-System ──────────────────────────────────────────────────────────

	/**
	 * Initialisiert das BossSystem und spawnt den level-spezifischen Boss.
	 *
	 * Level 1 → Der Nachbar (triggerX: 3300)
	 * Level 2 → The Butcher King (triggerX: 3200)
	 * Level 3 → Mega-Smoker 3000 (triggerX: 4200)
	 *
	 * Boss-Projektile nutzen einen eigenen Pool damit sie sich nicht mit
	 * Gegner-Projektilen des WeaponSystems mischen.
	 */
	private initBossSystem(): void {
		const bossPool = new ProjectilePool(this, "projectile_enemy");

		this.bossSystem = new BossSystem(
			this,
			bossPool,
			{
				onBossDefeated: (_bossId) => {
					// Level-Abschluss triggern — gleicher Mechanismus wie Level-End-Zone
					this.levelCompletionSystem.complete();
				},
				onBossDamaged: (_bossId, _hp, _maxHp) => {
					// HP-Bar wird intern vom BossSystem gerendert — kein extra UI-Event nötig.
					// Boss-Musik starten wenn noch nicht aktiv (erster Treffer = Boss-Fight hat begonnen)
					AudioManager.getInstance().playMusic(MUSIC_KEYS.BOSS);
				},
				onPlayerDamage: (damage, invMs) => {
					this.healthSystem.applyDamage(this.playerEntityId, damage, invMs);
				},
				spawnMeatMinion: (x, y) => {
					this.spawnEnemy(getEnemyDefinition(ENEMY_IDS.WUERSTCHEN_ZOMBIE), x, y);
				},
			},
			this.groundLayer,
			this.platformLayer,
			this.fallbackGroup,
		);

		// Boss-Spawns level-abhängig
		const groundY = (LEVEL_HEIGHT_TILES - 3) * TILE - 24;

		let bossId: "der_nachbar" | "butcher_king" | "mega_smoker_3000" = "der_nachbar";
		if (this.levelConfig.id === "level2") {
			bossId = "butcher_king";
		} else if (this.levelConfig.id === "level3") {
			bossId = "mega_smoker_3000";
		}

		const bossSpawnX =
			this.levelConfig.id === "level3" ? 4250 : this.levelConfig.id === "level2" ? 3250 : 3350;

		const boss = this.bossSystem.spawnBoss(bossId, bossSpawnX, groundY);
		this.bossSystem.setupBossTrigger(boss, this.player.sprite);
		this.bossSystem.setupBossProjectileOverlap(this.player.sprite);

		const playerPoolKeys = [
			"projectile_grillmeister",
			"projectile_smokey",
			"projectile_vegan",
			"projectile_baronin",
		] as const;
		this.bossSystem.setupBossOverlaps(playerPoolKeys, (key) => this.weaponSystem.getPool(key));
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
					AudioManager.getInstance().playSfx(SFX_KEYS.CHECKPOINT);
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

				// Steak-Golem Schildblock: frontale Projektile werden abgeblockt
				if (this.isShieldBlocking(enemyId, enemySprite, proj)) {
					pool.recycle(proj);
					this.flashShieldBlock(enemySprite);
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

		// HeroStats: Death für aktuellen Helden persistieren
		void this.persistHeroStat(this.activeHeroId, { deaths: 1 });

		// SFX + Haptic bei Held-Tod
		AudioManager.getInstance().playSfx(SFX_KEYS.HERO_DEATH);
		HapticHelper.heavy();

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

		const def = this.enemyDefinitionMap.get(enemyId);

		// Kill für Level-Completion tracken
		this.levelCompletionSystem.registerKill();

		// HeroStats: Kill für aktuellen Helden persistieren
		void this.persistHeroStat(this.activeHeroId, { kills: 1 });

		// Healthbar sofort entfernen
		this.enemyHealthBars.get(enemyId)?.destroy();
		this.enemyHealthBars.delete(enemyId);

		// SFX beim Gegner-Tod
		AudioManager.getInstance().playSfx(SFX_KEYS.EXPLOSION, 0.6);

		// Chicken-Bomber: Kamikaze-Explosion beim Tod
		if (def?.isKamikaze === true) {
			this.triggerKamikazeExplosion(sprite.x, sprite.y);
		}

		// Death-Effekt: orangerot Tint + Partikel-Burst
		sprite.setTint(0xff4400);
		this.spawnDeathParticles(sprite.x, sprite.y);

		// Hit-Stop: 2 Frames (~33ms) Welt-Pause bei Treffer für Punch-Feeling
		this.physics.world.pause();
		this.time.delayedCall(33, () => {
			this.physics.world.resume();
		});

		this.time.delayedCall(200, () => {
			sprite.destroy();
			this.enemySprites.delete(enemyId);
			this.enemyDefinitionMap.delete(enemyId);
			this.em.destroy(enemyId);
		});
	}

	/**
	 * Kamikaze-Explosion des Chicken-Bombers.
	 * AoE-Schaden im Radius von 64px — trifft Spieler, Gegner und Fässer.
	 * Visuell: orangefarbener Feuerring + Screen-Shake.
	 */
	private triggerKamikazeExplosion(cx: number, cy: number): void {
		const RADIUS = 64;
		const DAMAGE = 35;
		const radiusSq = RADIUS * RADIUS;

		// Visueller Feuerring
		const g = this.add.graphics();
		g.setDepth(DEPTH.ENEMIES + 1);
		g.fillStyle(0xff6600, 0.7);
		g.fillCircle(cx, cy, RADIUS);
		g.fillStyle(0xffcc00, 0.5);
		g.fillCircle(cx, cy, RADIUS * 0.5);
		this.tweens.add({
			targets: g,
			alpha: 0,
			scaleX: 1.4,
			scaleY: 1.4,
			duration: 350,
			onComplete: () => g.destroy(),
		});

		this.cameras.main.shake(180, 0.007);

		// Explosion SFX + Haptic
		AudioManager.getInstance().playSfx(SFX_KEYS.EXPLOSION);
		HapticHelper.heavy();

		// Spieler treffen
		const pdx = this.player.sprite.x - cx;
		const pdy = this.player.sprite.y - cy;
		if (pdx * pdx + pdy * pdy <= radiusSq) {
			this.healthSystem.applyDamage(this.playerEntityId, DAMAGE, 600);
		}

		// Andere Gegner treffen
		for (const [entityId, s] of this.enemySprites) {
			const dx = s.x - cx;
			const dy = s.y - cy;
			if (dx * dx + dy * dy <= radiusSq) {
				const ai = this.em.get(entityId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
				if (ai?.state !== "dead") {
					this.healthSystem.applyDamage(entityId, DAMAGE, 0);
					this.flashEnemyHit(s);
				}
			}
		}

		// Fässer in Reichweite zünden (Chain-Reaktion)
		for (const barrel of this.barrels) {
			if (barrel.isExploded()) {
				continue;
			}
			const bdx = barrel.sprite.x - cx;
			const bdy = barrel.sprite.y - cy;
			if (bdx * bdx + bdy * bdy <= radiusSq) {
				this.time.delayedCall(100, () => {
					barrel.takeDamage(999, (bx, by, br, bd) => this.onBarrelExplosion(bx, by, br, bd));
				});
			}
		}
	}

	/**
	 * Prüft ob ein Steak-Golem ein ankommendes Projektil mit seinem Schild blockiert.
	 *
	 * Bedingung: Gegner hat isShieldBlock=true UND das Projektil kommt von vorne
	 * (Projektil-VelocityX und Golem-Blickrichtung sind entgegengesetzt).
	 * Nur frontale Treffer auf gleicher Höhe (|dy| < 20px) werden geblockt —
	 * Schüsse von oben/unten gehen durch.
	 */
	private isShieldBlocking(
		enemyId: number,
		enemySprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
		proj: Phaser.Physics.Arcade.Image,
	): boolean {
		const def = this.enemyDefinitionMap.get(enemyId);
		if (def?.isShieldBlock !== true) {
			return false;
		}

		const ai = this.em.get(enemyId)?.getComponent<AIComponent>(COMPONENT_TYPES.AI);
		if (ai === undefined || ai.state === "dead") {
			return false;
		}

		// Höhendifferenz — Projektile von oben/unten passieren den Schild
		const dy = Math.abs(proj.y - enemySprite.y);
		if (dy > 20) {
			return false;
		}

		// Golem schaut links (flipX=true) → schützt von rechts (proj.velocityX < 0 käme von rechts)
		// Golem schaut rechts (flipX=false) → schützt von links (proj.velocityX > 0 käme von links)
		const projVx = proj.body?.velocity?.x ?? 0;
		const golemFacingRight = !enemySprite.flipX;

		// Blockiert wenn Projektil von der Seite kommt auf die der Golem schaut
		const projComesFromFront =
			(golemFacingRight && projVx > 0) || (!golemFacingRight && projVx < 0);

		return projComesFromFront;
	}

	/** Visuelles Feedback wenn der Steak-Golem ein Projektil blockt: blaues Schild-Flash. */
	private flashShieldBlock(sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void {
		sprite.setTint(0x4fc3f7);
		this.time.delayedCall(120, () => {
			if (sprite.active) {
				sprite.clearTint();
			}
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

	/**
	 * Spawnt einen kleinen Partikel-Burst als BBQ-Blut / Grilleffekt beim Gegner-Tod.
	 * Nutzt Phaser's built-in Particles API — kein extra Asset nötig (Graphics-Textur).
	 * 8–12 orangerote Funken die nach außen fliegen und schnell verblassen.
	 */
	private spawnDeathParticles(cx: number, cy: number): void {
		// Einfache Rechteck-Textur für Partikel (falls noch nicht vorhanden)
		const PART_TEX = "particle_spark";
		if (!this.textures.exists(PART_TEX)) {
			const gfx = this.make.graphics({ x: 0, y: 0 });
			gfx.fillStyle(0xff6600, 1);
			gfx.fillRect(0, 0, 4, 4);
			gfx.generateTexture(PART_TEX, 4, 4);
			gfx.destroy();
		}

		const emitter = this.add.particles(cx, cy, PART_TEX, {
			speed: { min: 60, max: 160 },
			angle: { min: 0, max: 360 },
			scale: { start: 1.2, end: 0 },
			alpha: { start: 1, end: 0 },
			lifespan: 400,
			quantity: 10,
			gravityY: 200,
			emitting: false,
		});
		emitter.setDepth(DEPTH.ENEMIES + 2);
		emitter.explode(10, 0, 0);

		// Emitter nach Lifetime aufräumen
		this.time.delayedCall(500, () => {
			emitter.destroy();
		});
	}

	private onHeroSpawned(heroId: HeroId, spawnX: number, spawnY: number): void {
		// HeroStats: Spielzeit des vorherigen Helden persistieren
		const elapsedSeconds = Math.round((Date.now() - this.heroSessionStartMs) / 1000);
		if (elapsedSeconds > 0) {
			void this.persistHeroStat(this.activeHeroId, { playTimeSeconds: elapsedSeconds });
		}

		// Neuen Helden setzen und Session-Timer neu starten
		this.activeHeroId = heroId;
		this.heroSessionStartMs = Date.now();

		// Fall-Tod-Flag zurücksetzen damit der nächste Held normal fallen kann
		this.isFallingToDeath = false;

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
		// HeroStats: Spielzeit beim Menu-Verlassen persistieren
		const elapsedSeconds = Math.round((Date.now() - this.heroSessionStartMs) / 1000);
		if (elapsedSeconds > 0) {
			void this.persistHeroStat(this.activeHeroId, { playTimeSeconds: elapsedSeconds });
		}
		this.heroSessionStartMs = Date.now();

		this.scene.stop(SCENE_KEYS.UI);
		this.scene.start(SCENE_KEYS.MENU);
	}

	/** Öffnet das Pause-Menü als überlagerte Scene — GameScene läuft weiter im Hintergrund. */
	private openPause(): void {
		if (this.isGameOver || !this.isInitialized) {
			return;
		}
		this.scene.launch(SCENE_KEYS.PAUSE);
	}

	// ─── HeroStats-Persistierung ──────────────────────────────────────────────

	/**
	 * Persistiert einen Stat-Delta für einen bestimmten Helden im SaveState.
	 * Addiert auf bestehende Werte (kein Überschreiben).
	 *
	 * @param heroId - Held dessen Stats aktualisiert werden
	 * @param delta  - Partielle HeroStats die addiert werden (kills, deaths, playTimeSeconds)
	 */
	private async persistHeroStat(
		heroId: HeroId,
		delta: Partial<{ kills: number; deaths: number; playTimeSeconds: number }>,
	): Promise<void> {
		const mgr = SaveManager.getInstance();
		const state = await mgr.load();
		const existing = state.heroes.heroStats[heroId] ?? {
			kills: 0,
			deaths: 0,
			playTimeSeconds: 0,
		};
		await mgr.save({
			...state,
			heroes: {
				...state.heroes,
				heroStats: {
					...state.heroes.heroStats,
					[heroId]: {
						kills: existing.kills + (delta.kills ?? 0),
						deaths: existing.deaths + (delta.deaths ?? 0),
						playTimeSeconds: existing.playTimeSeconds + (delta.playTimeSeconds ?? 0),
					},
				},
			},
		});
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
