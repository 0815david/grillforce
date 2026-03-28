import { SCENE_KEYS } from "@/config/constants";
import Phaser from "phaser";

/**
 * PreloadScene — lädt alle Assets mit Loading-Bar.
 * Nach dem Laden startet MenuScene.
 */
export class PreloadScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.PRELOAD });
	}

	public preload(): void {
		this.createLoadingBar();

		// Tileset (Kenney New Platformer Pack, CC0)
		this.load.image("kenney-platformer-tiles", "assets/tilesets/kenney-platformer-tiles.png");

		// Tilemaps
		this.load.tilemapTiledJSON("level1", "assets/tilemaps/level1.json");
		this.load.tilemapTiledJSON("level2", "assets/tilemaps/level2.json");
		this.load.tilemapTiledJSON("level3", "assets/tilemaps/level3.json");

		// SFX — Kenney Platformer Sounds (CC0)
		// Hinweis: sfx_jump-high hat Bindestrich im Dateinamen → Key trotzdem ohne
		const sfxBase = "assets/tilesets/kenney_platformer/Sounds";
		this.load.audio("sfx_jump", `${sfxBase}/sfx_jump.ogg`);
		this.load.audio("sfx_jump_high", `${sfxBase}/sfx_jump-high.ogg`);
		this.load.audio("sfx_bump", `${sfxBase}/sfx_bump.ogg`);
		this.load.audio("sfx_throw", `${sfxBase}/sfx_throw.ogg`);
		this.load.audio("sfx_hurt", `${sfxBase}/sfx_hurt.ogg`);
		this.load.audio("sfx_disappear", `${sfxBase}/sfx_disappear.ogg`);
		this.load.audio("sfx_gem", `${sfxBase}/sfx_gem.ogg`);
		this.load.audio("sfx_select", `${sfxBase}/sfx_select.ogg`);
		this.load.audio("sfx_coin", `${sfxBase}/sfx_coin.ogg`);
		this.load.audio("sfx_magic", `${sfxBase}/sfx_magic.ogg`);
	}

	public create(): void {
		this.scene.start(SCENE_KEYS.MENU);
	}

	private createLoadingBar(): void {
		const { width, height } = this.scale;
		const cx = width / 2;
		const cy = height / 2;

		const barBg = this.add.rectangle(cx, cy, 320, 20, 0x333333);
		const bar = this.add.rectangle(cx - 160, cy, 0, 20, 0xff6600);

		barBg.setOrigin(0.5, 0.5);
		bar.setOrigin(0, 0.5);

		this.load.on("progress", (value: number) => {
			bar.width = 320 * value;
		});

		this.add
			.text(cx, cy - 30, "GRILLFORCE wird geladen...", {
				fontSize: "16px",
				color: "#ff6600",
				fontFamily: "monospace",
			})
			.setOrigin(0.5);
	}
}
