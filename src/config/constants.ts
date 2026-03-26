// Scene-Keys — einziger Ort wo diese Strings stehen
export const SCENE_KEYS = {
	BOOT: "BootScene",
	PRELOAD: "PreloadScene",
	MENU: "MenuScene",
	GAME: "GameScene",
	UI: "UIScene",
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

// Tile-Größe — NIEMALS mischen
export const TILE_SIZE = 16 as const;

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
