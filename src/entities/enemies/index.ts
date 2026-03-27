import type { EnemyId } from "@/config/constants";
import { ENEMY_IDS } from "@/config/constants";

/**
 * EnemyDefinition — reine Datenstruktur für einen Gegnertyp.
 * Analog zu HeroDefinition — kein Phaser-State.
 */
export interface EnemyDefinition {
	readonly id: EnemyId;
	readonly name: string;

	// Stats
	readonly maxHp: number;
	readonly speed: number;

	// KI-Parameter
	readonly aggroRange: number;
	readonly attackRange: number;
	readonly patrolRadius: number;
	readonly attackCooldownMs: number;
	readonly attackDamage: number;

	/** true = schießt Projektile, false = Nahkampf */
	readonly isRanged: boolean;

	/** true = ignoriert Gravitation, bewegt sich frei in Y-Achse */
	readonly isFlying: boolean;

	/**
	 * true = Steak-Golem-Schildblock: blockiert frontale Projektile wenn der Spieler
	 * auf gleicher Höhe ist und der Golem in dessen Richtung schaut.
	 * Projektile die von vorne kommen werden ohne Schaden recycled.
	 */
	readonly isShieldBlock: boolean;

	/**
	 * true = Kamikaze-Gegner (Chicken-Bomber): explodiert beim Tod mit AoE-Schaden.
	 * GameScene registriert einen speziellen onEnemyDied-Hook für diese Typen.
	 */
	readonly isKamikaze: boolean;

	// Assets
	readonly textureKey: string;
	readonly projectileKey: string | null;
}

export const ENEMY_DEFINITIONS: Readonly<Record<EnemyId, EnemyDefinition>> = {
	[ENEMY_IDS.WUERSTCHEN_ZOMBIE]: {
		id: ENEMY_IDS.WUERSTCHEN_ZOMBIE,
		name: "Würstchen-Zombie",
		maxHp: 40,
		speed: 80,
		aggroRange: 200,
		attackRange: 30,
		patrolRadius: 80,
		attackCooldownMs: 1000,
		attackDamage: 10,
		isRanged: false,
		isFlying: false,
		isShieldBlock: false,
		isKamikaze: false,
		textureKey: "enemy_wuerstchen",
		projectileKey: null,
	},
	[ENEMY_IDS.STEAK_GOLEM]: {
		id: ENEMY_IDS.STEAK_GOLEM,
		name: "Steak-Golem",
		maxHp: 120,
		speed: 50,
		aggroRange: 150,
		attackRange: 40,
		patrolRadius: 60,
		attackCooldownMs: 1500,
		attackDamage: 25,
		isRanged: false,
		isFlying: false,
		isShieldBlock: true,
		isKamikaze: false,
		textureKey: "enemy_steak_golem",
		projectileKey: null,
	},
	[ENEMY_IDS.CHICKEN_BOMBER]: {
		id: ENEMY_IDS.CHICKEN_BOMBER,
		name: "Chicken-Bomber",
		maxHp: 30,
		speed: 140,
		aggroRange: 250,
		attackRange: 24,
		patrolRadius: 100,
		attackCooldownMs: 500,
		attackDamage: 35,
		isRanged: false,
		isFlying: false,
		isShieldBlock: false,
		isKamikaze: true,
		textureKey: "enemy_chicken_bomber",
		projectileKey: null,
	},
	[ENEMY_IDS.GRILL_RIVAL]: {
		id: ENEMY_IDS.GRILL_RIVAL,
		name: "Grillmeister-Rival",
		maxHp: 60,
		speed: 100,
		aggroRange: 300,
		attackRange: 200,
		patrolRadius: 80,
		attackCooldownMs: 1200,
		attackDamage: 12,
		isRanged: true,
		isFlying: false,
		isShieldBlock: false,
		isKamikaze: false,
		textureKey: "enemy_grill_rival",
		projectileKey: "projectile_enemy",
	},
	[ENEMY_IDS.KEBAB_DRONE]: {
		id: ENEMY_IDS.KEBAB_DRONE,
		name: "Kebab-Drohne",
		maxHp: 25,
		speed: 120,
		aggroRange: 280,
		attackRange: 160,
		patrolRadius: 120,
		attackCooldownMs: 1500,
		attackDamage: 8,
		isRanged: true,
		isFlying: true,
		isShieldBlock: false,
		isKamikaze: false,
		textureKey: "enemy_kebab_drone",
		projectileKey: "projectile_enemy",
	},
	[ENEMY_IDS.BEE]: {
		id: ENEMY_IDS.BEE,
		name: "Grillgarten-Biene",
		maxHp: 20,
		speed: 150,
		aggroRange: 0, // verfolgt niemanden — patrouilliert nur
		attackRange: 20,
		patrolRadius: 100,
		attackCooldownMs: 800,
		attackDamage: 8,
		isRanged: false,
		isFlying: true,
		isShieldBlock: false,
		isKamikaze: false,
		textureKey: "enemy_bee",
		projectileKey: null,
	},
} as const;

export function getEnemyDefinition(id: EnemyId): EnemyDefinition {
	return ENEMY_DEFINITIONS[id];
}
