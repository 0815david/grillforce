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

		// Assets werden hier in späteren Meilensteinen geladen.
		// Beispiel:
		// this.load.spritesheet("grillmeister", "assets/sprites/grillmeister.png", { ... });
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
