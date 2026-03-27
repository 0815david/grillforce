import { SCENE_KEYS } from "@/config/constants";
import { CUTSCENE_LEVEL1_INTRO } from "@/config/cutscenes";
import Phaser from "phaser";

/**
 * MenuScene — Hauptmenü.
 * Hero-Auswahl, Settings, Play-Button.
 * Läuft NICHT gleichzeitig mit GameScene.
 */
export class MenuScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.MENU });
	}

	public create(): void {
		const { width, height } = this.scale;
		const cx = width / 2;

		// Hintergrund
		this.add.rectangle(0, 0, width, height, 0x1a0a00).setOrigin(0, 0);

		// Titel
		this.add
			.text(cx, height * 0.25, "GRILLFORCE", {
				fontSize: "48px",
				color: "#ff6600",
				fontFamily: "monospace",
				fontStyle: "bold",
				stroke: "#000000",
				strokeThickness: 6,
			})
			.setOrigin(0.5);

		this.add
			.text(cx, height * 0.38, "BBQ or Die", {
				fontSize: "18px",
				color: "#ffaa44",
				fontFamily: "monospace",
			})
			.setOrigin(0.5);

		// Play-Button
		const playBtn = this.add
			.text(cx, height * 0.6, "[ SPIELEN ]", {
				fontSize: "28px",
				color: "#ffffff",
				fontFamily: "monospace",
				backgroundColor: "#ff6600",
				padding: { x: 20, y: 10 },
			})
			.setOrigin(0.5)
			.setInteractive({ useHandCursor: true });

		playBtn.on("pointerover", () => {
			playBtn.setStyle({ color: "#ff6600", backgroundColor: "#ffffff" });
		});

		playBtn.on("pointerout", () => {
			playBtn.setStyle({ color: "#ffffff", backgroundColor: "#ff6600" });
		});

		playBtn.on("pointerdown", () => {
			// CutsceneScene startet GameScene + UIScene nach Abschluss selbst
			this.scene.start(SCENE_KEYS.CUTSCENE, CUTSCENE_LEVEL1_INTRO);
		});

		// Version
		this.add
			.text(width - 10, height - 10, "v0.1.0 — M0 Scaffold", {
				fontSize: "10px",
				color: "#666666",
				fontFamily: "monospace",
			})
			.setOrigin(1, 1);
	}
}
