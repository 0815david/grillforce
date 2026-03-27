import { HERO_IDS } from "@/config/constants";
import type { HeroId } from "@/config/constants";
import type { HeroDefinition } from "@/entities/heroes/HeroDefinition";

/**
 * HERO_DEFINITIONS — vollständige Config-Map aller spielbaren Helden.
 *
 * Reihenfolge entspricht der Freischalt-Reihenfolge:
 *   Grillmeister → von Anfang an verfügbar
 *   Smokey Joe, Vegane Bedrohung, BBQ-Baronin → via M4 freischaltbar
 *
 * Texture-Keys müssen mit PreloadScene übereinstimmen.
 * In M1/M2 nutzen wir Placeholder-Texturen (player_idle, etc.).
 */
export const HERO_DEFINITIONS: Readonly<Record<HeroId, HeroDefinition>> = {
	[HERO_IDS.GRILLMEISTER]: {
		id: HERO_IDS.GRILLMEISTER,
		name: "Der Grillmeister",
		description: "Zange und Feuerball — klassisch, gefährlich, lecker.",
		maxHp: 100,
		speed: 200,
		jumpVelocity: -450,
		primaryDamage: 25,
		primaryFireRate: 3,
		primaryProjectileSpeed: 500,
		specialName: "Feuerball",
		specialDamage: 60,
		specialCooldownMs: 4000,
		textureIdle: "player_idle",
		textureRun: "player_run",
		textureJump: "player_jump",
		textureDuck: "player_duck",
		textureProjectile: "projectile_grillmeister",
	},
	[HERO_IDS.SMOKEY_JOE]: {
		id: HERO_IDS.SMOKEY_JOE,
		name: "Smokey Joe",
		description: "Räucherpistole + Nebel-Bombe. AoE-Utility-Held.",
		maxHp: 80,
		speed: 220,
		jumpVelocity: -460,
		primaryDamage: 15,
		primaryFireRate: 5,
		primaryProjectileSpeed: 400,
		specialName: "Nebel-Bombe",
		specialDamage: 40,
		specialCooldownMs: 6000,
		textureIdle: "player_idle_smokey_joe",
		textureRun: "player_run_smokey_joe",
		textureJump: "player_jump_smokey_joe",
		textureDuck: "player_duck_smokey_joe",
		textureProjectile: "projectile_smokey",
	},
	[HERO_IDS.VEGANE_BEDROHUNG]: {
		id: HERO_IDS.VEGANE_BEDROHUNG,
		name: "Die Vegane Bedrohung",
		description: "Gemüsespeer und Tofu-Schild. Nahkampf-Tank.",
		maxHp: 150,
		speed: 160,
		jumpVelocity: -400,
		primaryDamage: 40,
		primaryFireRate: 1.5,
		primaryProjectileSpeed: 300,
		specialName: "Tofu-Schild",
		specialDamage: 0,
		specialCooldownMs: 8000,
		textureIdle: "player_idle_vegane_bedrohung",
		textureRun: "player_run_vegane_bedrohung",
		textureJump: "player_jump_vegane_bedrohung",
		textureDuck: "player_duck_vegane_bedrohung",
		textureProjectile: "projectile_vegan",
	},
	[HERO_IDS.BBQ_BARONIN]: {
		id: HERO_IDS.BBQ_BARONIN,
		name: "BBQ-Baronin",
		description: "Rotisserie-Lanze und Dreh-Angriff. Beweglich und tödlich.",
		maxHp: 90,
		speed: 240,
		jumpVelocity: -480,
		primaryDamage: 20,
		primaryFireRate: 4,
		primaryProjectileSpeed: 600,
		specialName: "Rotisserie-Spin",
		specialDamage: 50,
		specialCooldownMs: 5000,
		textureIdle: "player_idle_bbq_baronin",
		textureRun: "player_run_bbq_baronin",
		textureJump: "player_jump_bbq_baronin",
		textureDuck: "player_duck_bbq_baronin",
		textureProjectile: "projectile_baronin",
	},
} as const;

/** Gibt eine HeroDefinition sicher zurück. Wirft wenn ID unbekannt. */
export function getHeroDefinition(id: HeroId): HeroDefinition {
	const def = HERO_DEFINITIONS[id];
	return def;
}
