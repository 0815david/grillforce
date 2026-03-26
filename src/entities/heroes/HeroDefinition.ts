import type { HeroId } from "@/config/constants";

/**
 * HeroDefinition — reine Datenstruktur, kein Phaser-State.
 * Beschreibt einen Helden vollständig: Stats, Waffe, Special-Ability.
 * Wird in heroes/index.ts als Config-Map gehalten.
 */
export interface HeroDefinition {
	readonly id: HeroId;
	readonly name: string;
	readonly description: string;

	// Stats
	readonly maxHp: number;
	readonly speed: number;
	readonly jumpVelocity: number;

	// Primärwaffe
	readonly primaryDamage: number;
	/** Schüsse pro Sekunde */
	readonly primaryFireRate: number;
	readonly primaryProjectileSpeed: number;

	// Spezialangriff
	readonly specialName: string;
	readonly specialDamage: number;
	/** Cooldown in Millisekunden */
	readonly specialCooldownMs: number;

	// Assets (Texture-Keys — werden in PreloadScene geladen)
	readonly textureIdle: string;
	readonly textureRun: string;
	readonly textureJump: string;
	readonly textureDuck: string;
	readonly textureProjectile: string;
}
