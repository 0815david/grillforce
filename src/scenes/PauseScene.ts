import { DEPTH, SCENE_KEYS } from "@/config/constants";
import Phaser from "phaser";

/**
 * PauseScene — Pause-Overlay über GameScene + UIScene.
 *
 * Wird via `scene.launch(SCENE_KEYS.PAUSE)` gestartet (parallel).
 * Pausiert GameScene + UIScene und blendet ein Overlay ein.
 *
 * Buttons:
 *  - Weiterspielen → Scene resume
 *  - Einstellungen → SettingsScene (über PauseScene gelauncht)
 *  - Menü → Stop Game + UI, Start Menu
 */
export class PauseScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.PAUSE });
	}

	public create(): void {
		const { width, height } = this.scale;
		const cx = width / 2;
		const cy = height / 2;

		// GameScene + UIScene pausieren
		this.scene.pause(SCENE_KEYS.GAME);
		this.scene.pause(SCENE_KEYS.UI);

		// Dunkles Overlay
		this.add
			.rectangle(cx, cy, width, height, 0x000000, 0.65)
			.setDepth(DEPTH.UI + 20)
			.setScrollFactor(0);

		// Panel
		this.add
			.rectangle(cx, cy, 240, 180, 0x1a0e00, 0.97)
			.setStrokeStyle(2, 0xff6600)
			.setDepth(DEPTH.UI + 21)
			.setScrollFactor(0);

		// Titel
		this.add
			.text(cx, cy - 70, "PAUSE", {
				fontSize: "20px",
				color: "#ff6600",
				fontFamily: "monospace",
				fontStyle: "bold",
				stroke: "#000000",
				strokeThickness: 4,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 22)
			.setScrollFactor(0);

		// Buttons
		this.makeButton(cx, cy - 25, "[ WEITERSPIELEN ]", "#ffffff", "#ff6600", () => {
			this.resume();
		});

		this.makeButton(cx, cy + 20, "[ EINSTELLUNGEN ]", "#cccccc", "#ff6600", () => {
			this.scene.launch(SCENE_KEYS.SETTINGS, { fromPause: true });
			this.scene.pause(SCENE_KEYS.PAUSE);
		});

		this.makeButton(cx, cy + 65, "[ MENÜ ]", "#ff4444", "#aa0000", () => {
			this.scene.stop(SCENE_KEYS.PAUSE);
			this.scene.stop(SCENE_KEYS.UI);
			this.scene.stop(SCENE_KEYS.GAME);
			this.scene.start(SCENE_KEYS.MENU);
		});

		// ESC/P → Resume
		this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on("down", () => {
			this.resume();
		});
		this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.P).on("down", () => {
			this.resume();
		});
	}

	// ─── Private ─────────────────────────────────────────────────────────────

	private resume(): void {
		this.scene.resume(SCENE_KEYS.GAME);
		this.scene.resume(SCENE_KEYS.UI);
		this.scene.stop(SCENE_KEYS.PAUSE);
	}

	private makeButton(
		x: number,
		y: number,
		label: string,
		colorIdle: string,
		colorHover: string,
		onClick: () => void,
	): void {
		const btn = this.add
			.text(x, y, label, {
				fontSize: "11px",
				color: colorIdle,
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 2,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 22)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });

		btn.on("pointerover", () => btn.setColor(colorHover));
		btn.on("pointerout", () => btn.setColor(colorIdle));
		btn.on("pointerdown", onClick);
	}
}
