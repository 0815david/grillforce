// Scene-Keys — einziger Ort wo diese Strings stehen
export const SCENE_KEYS = {
	BOOT: "BootScene",
	PRELOAD: "PreloadScene",
	MENU: "MenuScene",
	HERO_SELECT: "HeroSelectScene",
	GAME: "GameScene",
	UI: "UIScene",
	CUTSCENE: "CutsceneScene",
	PAUSE: "PauseScene",
	SETTINGS: "SettingsScene",
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

// Tile-Größe — NIEMALS mischen
export const TILE_SIZE = 16 as const;

// Sprite-Skalierung — gilt für Spieler, Gegner und Projektile
// Sprites sind 48×48px natürlich; bei 0.5 → effektiv 24×24px auf dem Canvas
export const SPRITE_SCALE = 0.5 as const;

// Held-IDs
export const HERO_IDS = {
	GRILLMEISTER: "grillmeister",
	SMOKEY_JOE: "smokey_joe",
	VEGANE_BEDROHUNG: "vegane_bedrohung",
	BBQ_BARONIN: "bbq_baronin",
} as const;

export type HeroId = (typeof HERO_IDS)[keyof typeof HERO_IDS];

// Gegner-IDs
export const ENEMY_IDS = {
	WUERSTCHEN_ZOMBIE: "wuerstchen_zombie",
	STEAK_GOLEM: "steak_golem",
	CHICKEN_BOMBER: "chicken_bomber",
	GRILL_RIVAL: "grill_rival",
	KEBAB_DRONE: "kebab_drone",
	BEE: "bee",
} as const;

export type EnemyId = (typeof ENEMY_IDS)[keyof typeof ENEMY_IDS];

// Boss-IDs
export const BOSS_IDS = {
	DER_NACHBAR: "der_nachbar",
	BUTCHER_KING: "butcher_king",
	MEGA_SMOKER_3000: "mega_smoker_3000",
} as const;

export type BossId = (typeof BOSS_IDS)[keyof typeof BOSS_IDS];

// Physics-Konstanten
export const PHYSICS = {
	GRAVITY: 800,
	PLAYER_SPEED: 200,
	PLAYER_JUMP_VELOCITY: -450,
} as const;

// Layer-Tiefen (Phaser depth)
export const DEPTH = {
	BACKGROUND: 0,
	TILES: 10,
	ENEMIES: 20,
	PLAYER: 30,
	PROJECTILES: 25,
	PARTICLES: 35,
	UI: 100,
} as const;

/**
 * Events die GameScene via scene.events an UIScene sendet.
 * UIScene lauscht darauf um HUD zu aktualisieren.
 */
export const UI_EVENTS = {
	/** Payload: { entityId: number, hp: number, maxHp: number } */
	HP_CHANGED: "ui:hp_changed",
	/** Payload: { heroId: HeroId } */
	HERO_CHANGED: "ui:hero_changed",
	/** Payload: { count: number } */
	HEROES_REMAINING: "ui:heroes_remaining",
	/** Payload: LevelCompletePayload */
	LEVEL_COMPLETE: "ui:level_complete",
} as const;

export interface LevelCompletePayload {
	levelId: string;
	rating: import("@/save/SaveState").BbqRating;
	enemiesKilled: number;
	deaths: number;
	timeSeconds: number;
}

/** Eine einzelne Textzeile in einer Cutscene */
export interface CutsceneLine {
	/** Wer spricht — leer = Erzähler-Text ohne Portrait */
	speaker: string;
	text: string;
	/** Optional: Portrait-Textur-Key (muss in PreloadScene geladen sein) */
	portrait?: string;
}

/**
 * Payload für CutsceneScene.
 * Nach Abschluss wird `nextScene` gestartet (mit optionalem `nextSceneData`).
 * `launchScenes` werden zusätzlich via `scene.launch()` gestartet (parallel).
 */
export interface CutscenePayload {
	lines: CutsceneLine[];
	nextScene: SceneKey;
	nextSceneData?: Record<string, unknown>;
	/** Szenen die parallel zur nextScene gestartet werden (z.B. UIScene) */
	launchScenes?: SceneKey[];
}
