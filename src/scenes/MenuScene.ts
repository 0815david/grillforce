import { SCENE_KEYS } from "@/config/constants";
import { AudioManager, MUSIC_KEYS } from "@/managers/AudioManager";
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

		// AudioManager initialisieren + Menü-Musik starten
		void AudioManager.getInstance()
			.init(this)
			.then(() => {
				AudioManager.getInstance().playMusic(MUSIC_KEYS.MENU);
			});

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
			.text(cx, height * 0.57, "[ SPIELEN ]", {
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
			AudioManager.getInstance().stopMusic();
			this.scene.start(SCENE_KEYS.HERO_SELECT);
		});

		// Settings-Button
		const settingsBtn = this.add
			.text(cx, height * 0.72, "[ EINSTELLUNGEN ]", {
				fontSize: "14px",
				color: "#aaaaaa",
				fontFamily: "monospace",
			})
			.setOrigin(0.5)
			.setInteractive({ useHandCursor: true });

		settingsBtn.on("pointerover", () => settingsBtn.setColor("#ff6600"));
		settingsBtn.on("pointerout", () => settingsBtn.setColor("#aaaaaa"));
		settingsBtn.on("pointerdown", () => {
			this.scene.start(SCENE_KEYS.SETTINGS, { fromPause: false });
		});

		// Version
		this.add
			.text(width - 10, height - 10, "v0.7.0 — M6 Touch & M7 Audio", {
				fontSize: "10px",
				color: "#666666",
				fontFamily: "monospace",
			})
			.setOrigin(1, 1);
	}
}
