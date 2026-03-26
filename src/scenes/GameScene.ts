import { DEPTH, PHYSICS, SCENE_KEYS } from "@/config/constants";
import Phaser from "phaser";

/**
 * GameScene — Hauptspiel-Szene.
 * ECS, Physik, Level, Held-Steuerung.
 * Kommuniziert mit UIScene NUR via Phaser EventEmitter.
 */
export class GameScene extends Phaser.Scene {
	// Hello-World Placeholder — wird in M1 durch echte Entities ersetzt
	private playerRect!: Phaser.GameObjects.Rectangle;
	private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
	private playerVelocityY = 0;
	private isOnGround = false;

	constructor() {
		super({ key: SCENE_KEYS.GAME });
	}

	public create(): void {
		const { width, height } = this.scale;

		// Schwarzer Hintergrund
		this.add.rectangle(0, 0, width, height, 0x0a0500).setOrigin(0, 0);

		// Boden-Placeholder
		const ground = this.add
			.rectangle(0, height - 40, width, 40, 0x553300)
			.setOrigin(0, 0)
			.setDepth(DEPTH.TILES);

		// Spieler-Placeholder (weißes Quadrat = Sieg laut M0-Definition)
		this.playerRect = this.add
			.rectangle(width / 2, height - 80, 32, 32, 0xffffff)
			.setDepth(DEPTH.PLAYER);

		// Plattform-Placeholder
		this.add
			.rectangle(200, height - 120, 120, 16, 0x885500)
			.setOrigin(0, 0)
			.setDepth(DEPTH.TILES);
		this.add
			.rectangle(500, height - 180, 120, 16, 0x885500)
			.setOrigin(0, 0)
			.setDepth(DEPTH.TILES);

		// Info-Text
		this.add
			.text(10, 10, "M0 Hello-World — Pfeil-Tasten + Leertaste", {
				fontSize: "12px",
				color: "#ff6600",
				fontFamily: "monospace",
			})
			.setDepth(DEPTH.UI);

		this.add
			.text(10, 28, "ESC = Menü", {
				fontSize: "10px",
				color: "#888888",
				fontFamily: "monospace",
			})
			.setDepth(DEPTH.UI);

		// Suppress unused variable warning — ground wird in M1 zur Arcade Physics
		void ground;

		// Input
		const keyboard = this.input.keyboard;
		if (keyboard === null) {
			throw new Error("Keyboard-Input nicht verfügbar");
		}
		this.cursors = keyboard.createCursorKeys();

		keyboard.on("keydown-ESC", () => {
			this.scene.stop(SCENE_KEYS.UI);
			this.scene.start(SCENE_KEYS.MENU);
		});
	}

	public update(_time: number, delta: number): void {
		const { height } = this.scale;
		const dt = delta / 1000;

		// Simpler Pseudo-Physik-Placeholder bis Arcade Physics in M1 kommt
		const groundY = height - 40 - 16; // Boden-Y minus halbe Spielerhöhe

		// Gravitation
		this.playerVelocityY += PHYSICS.GRAVITY * dt;

		// Boden-Kollision (Placeholder — echte Physik kommt in M1)
		if (this.playerRect.y >= groundY) {
			this.playerRect.y = groundY;
			this.playerVelocityY = 0;
			this.isOnGround = true;
		} else {
			this.isOnGround = false;
		}

		// Bewegung
		if (this.cursors.left.isDown) {
			this.playerRect.x -= PHYSICS.PLAYER_SPEED * dt;
		}
		if (this.cursors.right.isDown) {
			this.playerRect.x += PHYSICS.PLAYER_SPEED * dt;
		}

		// Sprung
		if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.isOnGround) {
			this.playerVelocityY = PHYSICS.PLAYER_JUMP_VELOCITY;
			this.isOnGround = false;
		}

		this.playerRect.y += this.playerVelocityY * dt;

		// Screen-Bounds
		this.playerRect.x = Phaser.Math.Clamp(this.playerRect.x, 16, this.scale.width - 16);
	}
}
