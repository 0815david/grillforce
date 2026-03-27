import { PHYSICS, SPRITE_SCALE } from "@/config/constants";
import type { PlayerInput } from "@/input/TouchControls";
import type Phaser from "phaser";

export type PlayerState = "idle" | "run" | "jump" | "duck" | "fall";

/**
 * Player — kapselt Spieler-Sprite, Physik und Animationen.
 * Wird von GameScene erstellt und per update() getrieben.
 * Kennt keine Szene direkt — bekommt alles übergeben.
 */
export class Player {
	public readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

	private currentState: PlayerState = "idle";
	private jumpBufferTimer = 0;
	private readonly JUMP_BUFFER_MS = 100; // Coyote-Time-Variante

	public constructor(scene: Phaser.Scene, x: number, y: number) {
		this.sprite = scene.physics.add.sprite(x, y, "player_idle", 0);
		this.sprite.setCollideWorldBounds(true);
		this.sprite.setGravityY(0); // Gravitation kommt von der Arcade-Physics-World
		this.sprite.setScale(SPRITE_SCALE);
		// setSize/setOffset arbeiten im unskalierten Textur-Koordinatenraum (48px-Basis).
		// Der Physics-Body wird intern mit SPRITE_SCALE multipliziert.
		// ~75% der Textur → 36×42, zentriert: offset (6, 4)
		this.sprite.body.setSize(36, 42);
		this.sprite.body.setOffset(6, 4);

		this.registerAnimations(scene);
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

	private playAnimation(state: PlayerState): void {
		switch (state) {
			case "idle":
				this.sprite.play("anim_idle", true);
				break;
			case "run":
				this.sprite.play("anim_run", true);
				break;
			case "jump":
			case "fall":
				this.sprite.play("anim_jump", true);
				break;
			case "duck":
				this.sprite.play("anim_duck", true);
				break;
		}
	}

	private registerAnimations(scene: Phaser.Scene): void {
		const anims = scene.anims;

		if (!anims.exists("anim_idle")) {
			anims.create({
				key: "anim_idle",
				frames: [
					{ key: "player_idle", frame: 0 },
					{ key: "player_idle", frame: 1 },
				],
				frameRate: 3,
				repeat: -1,
			});
		}

		if (!anims.exists("anim_run")) {
			anims.create({
				key: "anim_run",
				frames: [
					{ key: "player_run", frame: 0 },
					{ key: "player_run", frame: 1 },
					{ key: "player_run", frame: 2 },
					{ key: "player_run", frame: 3 },
				],
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!anims.exists("anim_jump")) {
			anims.create({
				key: "anim_jump",
				frames: [{ key: "player_jump", frame: 0 }],
				frameRate: 1,
				repeat: -1,
			});
		}

		if (!anims.exists("anim_duck")) {
			anims.create({
				key: "anim_duck",
				frames: [{ key: "player_duck", frame: 0 }],
				frameRate: 1,
				repeat: -1,
			});
		}
	}
}
