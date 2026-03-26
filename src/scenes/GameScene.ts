import { createPlayerTextures, createTileTextures } from "@/assets/PlaceholderAssets";
import { DEPTH, SCENE_KEYS } from "@/config/constants";
import { Player } from "@/entities/Player";
import { TOUCH_INPUT_EVENT } from "@/input/TouchControls";
import type { PlayerInput } from "@/input/TouchControls";
import Phaser from "phaser";

const LEVEL_WIDTH_TILES = 80;
const LEVEL_HEIGHT_TILES = 20;
const TILE = 16;

/**
 * GameScene — Hauptspiel-Szene.
 * Arcade Physics, Tilemap, Spieler-Movement, Kamera.
 * Kommuniziert mit UIScene NUR via Phaser EventEmitter.
 */
export class GameScene extends Phaser.Scene {
	private player!: Player;
	private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
	private keyA!: Phaser.Input.Keyboard.Key;
	private keyD!: Phaser.Input.Keyboard.Key;
	private keyW!: Phaser.Input.Keyboard.Key;
	private keyS!: Phaser.Input.Keyboard.Key;
	private staticGroup!: Phaser.Physics.Arcade.StaticGroup;

	// Letzter Touch-Input — wird von UIScene via game.events befüllt
	private touchInput: PlayerInput = {
		left: false,
		right: false,
		jump: false,
		duck: false,
		shoot: false,
	};

	constructor() {
		super({ key: SCENE_KEYS.GAME });
	}

	public create(): void {
		const levelW = LEVEL_WIDTH_TILES * TILE;
		const levelH = LEVEL_HEIGHT_TILES * TILE;

		// Physik-World-Bounds auf Level-Größe setzen
		this.physics.world.setBounds(0, 0, levelW, levelH);

		// Placeholder-Assets erzeugen
		createTileTextures(this);
		createPlayerTextures(this);

		// Hintergrund
		this.add.rectangle(0, 0, levelW, levelH, 0x5588cc).setOrigin(0, 0).setDepth(DEPTH.BACKGROUND);

		// Parallax-Wolken (einfacher Placeholder)
		this.createClouds(levelW, levelH);

		// Tilemap aus Code erzeugen (bis Tiled-Integration in M3)
		this.staticGroup = this.physics.add.staticGroup();

		this.buildLevel(levelW, levelH);

		// Spieler
		this.player = new Player(this, 48, levelH - 80);

		// Kollision: Spieler ↔ Boden/Plattformen
		this.physics.add.collider(this.player.sprite, this.staticGroup);

		// Kamera
		this.cameras.main.setBounds(0, 0, levelW, levelH);
		this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
		this.cameras.main.setZoom(2);

		// Touch-Input via globalen EventBus empfangen (UIScene publiziert)
		this.game.events.on(TOUCH_INPUT_EVENT, (input: PlayerInput) => {
			this.touchInput = input;
		});

		// Input — Keyboard (Desktop), Touch kommt via EventBus von UIScene
		const keyboard = this.input.keyboard;
		if (keyboard !== null) {
			this.cursors = keyboard.createCursorKeys();
			this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
			this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
			this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
			this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);

			keyboard.on("keydown-ESC", () => {
				this.scene.stop(SCENE_KEYS.UI);
				this.scene.start(SCENE_KEYS.MENU);
			});
		}

		this.events.once("shutdown", () => {
			this.game.events.off(TOUCH_INPUT_EVENT);
		});

		// Debug-Info (nur Dev)
		if (import.meta.env.DEV) {
			this.add
				.text(4, 4, "M1 — Arcade Physics + Tilemap\nESC = Menü  |  WASD / Pfeile", {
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

	public update(_time: number, delta: number): void {
		// Keyboard-State (kann null sein auf Android ohne physische Tastatur)
		const kbLeft = this.cursors?.left.isDown || this.keyA?.isDown;
		const kbRight = this.cursors?.right.isDown || this.keyD?.isDown;
		const kbJump = this.cursors?.up.isDown || this.cursors?.space.isDown || this.keyW?.isDown;
		const kbDuck = this.cursors?.down.isDown || this.keyS?.isDown;

		this.player.update(
			{
				left: this.touchInput.left || kbLeft,
				right: this.touchInput.right || kbRight,
				jump: this.touchInput.jump || kbJump,
				duck: this.touchInput.duck || kbDuck,
				shoot: this.touchInput.shoot,
			},
			delta,
		);
	}

	// ─── Level-Builder ──────────────────────────────────────────────────────────

	private buildLevel(levelW: number, levelH: number): void {
		// Durchgehender Boden
		for (let x = 0; x < levelW; x += TILE) {
			this.addTile(x, levelH - TILE, "tile_ground");
			this.addTile(x, levelH - TILE * 2, "tile_ground");
		}

		// Abgrund-Schutz links/rechts
		for (let y = levelH - TILE * 10; y < levelH; y += TILE) {
			this.addTile(0, y, "tile_ground");
			this.addTile(levelW - TILE, y, "tile_ground");
		}

		// Plattformen — manuell gesetzt, interessantes Layout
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
			// Hoch-Plattformen
			{ x: 15, y: 8, w: 3 },
			{ x: 35, y: 7, w: 4 },
			{ x: 55, y: 8, w: 3 },
		];

		for (const p of platforms) {
			for (let i = 0; i < p.w; i++) {
				this.addTile((p.x + i) * TILE, p.y * TILE, "tile_platform");
			}
		}
	}

	private addTile(x: number, y: number, textureKey: string): void {
		const tile = this.staticGroup.create(x, y, textureKey) as Phaser.Physics.Arcade.Image;
		tile.setOrigin(0, 0);
		tile.setDepth(DEPTH.TILES);
		tile.refreshBody();
	}

	private createClouds(levelW: number, _levelH: number): void {
		const cloudPositions = [
			{ x: 80, y: 40 },
			{ x: 250, y: 30 },
			{ x: 480, y: 50 },
			{ x: 700, y: 35 },
			{ x: 950, y: 45 },
			{ x: 1150, y: 28 },
		];

		for (const pos of cloudPositions) {
			// Einfache Rechteck-Wolken als Placeholder
			this.add
				.rectangle(pos.x, pos.y, 48, 16, 0xffffff, 200)
				.setOrigin(0, 0)
				.setDepth(DEPTH.BACKGROUND + 1)
				.setScrollFactor(0.3); // Parallax
		}
		void levelW;
	}
}
