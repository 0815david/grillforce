import { PHYSICS, SPRITE_SCALE } from "@/config/constants";
import type { HeroId } from "@/config/constants";
import type { HeroDefinition } from "@/entities/heroes/HeroDefinition";
import type { PlayerInput } from "@/input/TouchControls";
import type Phaser from "phaser";

export type PlayerState = "idle" | "run" | "jump" | "duck" | "fall";

/**
 * Player — kapselt Spieler-Sprite, Physik und Animationen.
 * Wird von GameScene erstellt und per update() getrieben.
 * Kennt keine Szene direkt — bekommt alles übergeben.
 *
 * M4: Unterstützt hero-spezifische Animations-Keys via switchHero().
 * Animationsschlüssel-Konvention: anim_{state}_{heroId}
 * Sondertfall Grillmeister: anim_{state} (kein Suffix, Rückwärts-Kompatibilität)
 */
export class Player {
	public readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

	private currentState: PlayerState = "idle";
	private jumpBufferTimer = 0;
	private readonly JUMP_BUFFER_MS = 100; // Coyote-Time-Variante
	private activeHeroId: HeroId = "grillmeister";

	public constructor(scene: Phaser.Scene, x: number, y: number, heroDef: HeroDefinition) {
		this.sprite = scene.physics.add.sprite(x, y, heroDef.textureIdle, 0);
		// Weltgrenzen-Kollision deaktivieren — Fall-Tod wird in GameScene per Y-Check gehandelt.
		// Linke/Rechte Grenze wird durch das Tilemap-Level selbst begrenzt.
		this.sprite.setCollideWorldBounds(false);
		this.sprite.setGravityY(0); // Gravitation kommt von der Arcade-Physics-World
		this.sprite.setScale(SPRITE_SCALE);
		// setSize/setOffset arbeiten im unskalierten Textur-Koordinatenraum (48px-Basis).
		// Der Physics-Body wird intern mit SPRITE_SCALE multipliziert.
		// ~75% der Textur → 36×42, zentriert: offset (6, 4)
		this.sprite.body.setSize(36, 42);
		this.sprite.body.setOffset(6, 4);

		this.activeHeroId = heroDef.id;
		this.registerAnimationsForHero(scene, heroDef);
		this.playAnimation("idle");
	}

	/**
	 * Wechselt den aktiven Helden — tauscht Texturen und Animationen.
	 * Muss aufgerufen werden wenn RespawnSystem einen neuen Helden spawnt.
	 */
	public switchHero(scene: Phaser.Scene, heroDef: HeroDefinition): void {
		this.activeHeroId = heroDef.id;
		this.registerAnimationsForHero(scene, heroDef);
		this.currentState = "idle";
		this.playAnimation("idle");
	}

	public update(input: PlayerInput, delta: number): void {
		const body = this.sprite.body;
		const onGround = body.blocked.down;

		// Jump-Buffer: kurz vor Landung gedrückter Sprung wird trotzdem ausgeführt
		if (input.jump && !onGround) {
			this.jumpBufferTimer = this.JUMP_BUFFER_MS;
		} else {
			this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
		}

		// Horizontale Bewegung
		if (!(input.duck && onGround)) {
			if (input.left) {
				this.sprite.setVelocityX(-PHYSICS.PLAYER_SPEED);
				this.sprite.setFlipX(true);
			} else if (input.right) {
				this.sprite.setVelocityX(PHYSICS.PLAYER_SPEED);
				this.sprite.setFlipX(false);
			} else {
				// Friction — abruptes Stoppen (BroForce-Style)
				this.sprite.setVelocityX(0);
			}
		} else {
			// Geduckt: kein Bewegen
			this.sprite.setVelocityX(0);
		}

		// Sprung
		const shouldJump = (input.jump && onGround) || (onGround && this.jumpBufferTimer > 0);
		if (shouldJump) {
			this.sprite.setVelocityY(PHYSICS.PLAYER_JUMP_VELOCITY);
			this.jumpBufferTimer = 0;
		}

		// Zustand bestimmen
		const newState = this.resolveState(input, onGround);
		if (newState !== this.currentState) {
			this.currentState = newState;
			this.playAnimation(newState);
		}
	}

	public getState(): PlayerState {
		return this.currentState;
	}

	public destroy(): void {
		this.sprite.destroy();
	}

	private resolveState(input: PlayerInput, onGround: boolean): PlayerState {
		if (!onGround) {
			return this.sprite.body.velocity.y < 0 ? "jump" : "fall";
		}
		if (input.duck) {
			return "duck";
		}
		if (input.left || input.right) {
			return "run";
		}
		return "idle";
	}

	/** Gibt den Animations-Key für den aktuell aktiven Helden zurück. */
	private animKey(state: PlayerState): string {
		// Grillmeister hat keinen Suffix (Rückwärts-Kompatibilität mit M1/M2-Assets)
		const suffix = this.activeHeroId === "grillmeister" ? "" : `_${this.activeHeroId}`;
		return `anim_${state}${suffix}`;
	}

	private playAnimation(state: PlayerState): void {
		const key = this.animKey(state === "fall" ? "jump" : state);
		this.sprite.play(key, true);
	}

	/**
	 * Registriert alle 4 Animations-States für einen Helden.
	 * Prüft zuerst ob sie schon existieren — idempotent beim mehrfachen Aufrufen.
	 */
	private registerAnimationsForHero(scene: Phaser.Scene, heroDef: HeroDefinition): void {
		const anims = scene.anims;
		const heroId = heroDef.id;
		const suffix = heroId === "grillmeister" ? "" : `_${heroId}`;

		if (!anims.exists(`anim_idle${suffix}`)) {
			anims.create({
				key: `anim_idle${suffix}`,
				frames: [
					{ key: heroDef.textureIdle, frame: 0 },
					{ key: heroDef.textureIdle, frame: 1 },
				],
				frameRate: 3,
				repeat: -1,
			});
		}

		if (!anims.exists(`anim_run${suffix}`)) {
			anims.create({
				key: `anim_run${suffix}`,
				frames: [
					{ key: heroDef.textureRun, frame: 0 },
					{ key: heroDef.textureRun, frame: 1 },
					{ key: heroDef.textureRun, frame: 2 },
					{ key: heroDef.textureRun, frame: 3 },
				],
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!anims.exists(`anim_jump${suffix}`)) {
			anims.create({
				key: `anim_jump${suffix}`,
				frames: [{ key: heroDef.textureJump, frame: 0 }],
				frameRate: 1,
				repeat: -1,
			});
		}

		if (!anims.exists(`anim_duck${suffix}`)) {
			anims.create({
				key: `anim_duck${suffix}`,
				frames: [{ key: heroDef.textureDuck, frame: 0 }],
				frameRate: 1,
				repeat: -1,
			});
		}
	}
}
