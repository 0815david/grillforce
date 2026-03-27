import type { HeroId } from "@/config/constants";
import type { Component } from "@/entities/Entity";

export const COMPONENT_TYPES = {
	HEALTH: "HealthComponent",
	WEAPON: "WeaponComponent",
	MOVEMENT: "MovementComponent",
	AI: "AIComponent",
	HERO: "HeroComponent",
} as const;

export interface HealthComponent extends Component {
	readonly type: typeof COMPONENT_TYPES.HEALTH;
	hp: number;
	maxHp: number;
	invincible: boolean;
	invincibilityFrames: number;
}

export function createHealthComponent(maxHp: number): HealthComponent {
	return {
		type: COMPONENT_TYPES.HEALTH,
		hp: maxHp,
		maxHp,
		invincible: false,
		invincibilityFrames: 0,
	};
}

export interface WeaponComponent extends Component {
	readonly type: typeof COMPONENT_TYPES.WEAPON;
	damage: number;
	fireRate: number;
	lastFiredAt: number;
	projectileSpeed: number;
}

export function createWeaponComponent(
	damage: number,
	fireRate: number,
	projectileSpeed = 400,
): WeaponComponent {
	return {
		type: COMPONENT_TYPES.WEAPON,
		damage,
		fireRate,
		lastFiredAt: 0,
		projectileSpeed,
	};
}

export interface MovementComponent extends Component {
	readonly type: typeof COMPONENT_TYPES.MOVEMENT;
	speed: number;
	jumpVelocity: number;
	isOnGround: boolean;
	facingDirection: "left" | "right";
}

export function createMovementComponent(speed: number, jumpVelocity: number): MovementComponent {
	return {
		type: COMPONENT_TYPES.MOVEMENT,
		speed,
		jumpVelocity,
		isOnGround: false,
		facingDirection: "right",
	};
}

// ─── HeroComponent ──────────────────────────────────────────────────────────

export interface HeroComponent extends Component {
	readonly type: typeof COMPONENT_TYPES.HERO;
	heroId: HeroId;
	specialCooldownMs: number;
	lastSpecialAt: number;
}

export function createHeroComponent(heroId: HeroId, specialCooldownMs: number): HeroComponent {
	return {
		type: COMPONENT_TYPES.HERO,
		heroId,
		specialCooldownMs,
		lastSpecialAt: 0,
	};
}

// ─── AIComponent ────────────────────────────────────────────────────────────

export type AIState = "idle" | "patrol" | "chase" | "attack" | "dead";

export interface AIComponent extends Component {
	readonly type: typeof COMPONENT_TYPES.AI;
	state: AIState;
	aggroRange: number;
	attackRange: number;
	patrolOriginX: number;
	patrolOriginY: number;
	patrolRadius: number;
	patrolDirection: 1 | -1;
	attackCooldownMs: number;
	lastAttackAt: number;
	/** Ignoriert Gravitation und Abgrund-Sensor — Bienen, Drohnen etc. */
	isFlying: boolean;
}

export function createAIComponent(
	aggroRange: number,
	attackRange: number,
	patrolOriginX: number,
	patrolRadius: number,
	attackCooldownMs: number,
	isFlying = false,
	patrolOriginY = 0,
): AIComponent {
	return {
		type: COMPONENT_TYPES.AI,
		state: "patrol",
		aggroRange,
		attackRange,
		patrolOriginX,
		patrolOriginY,
		patrolRadius,
		patrolDirection: 1,
		attackCooldownMs,
		lastAttackAt: 0,
		isFlying,
	};
}
