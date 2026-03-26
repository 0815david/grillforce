import { DEPTH, SCENE_KEYS } from "@/config/constants";
import Phaser from "phaser";

/**
 * UIScene — HUD, Achievement-Toast, Pause-Overlay.
 * Läuft IMMER parallel zur aktiven Szene (außer Boot/Preload).
 * Kommuniziert mit GameScene NUR via Phaser EventEmitter — niemals direkte Referenzen.
 */
export class UIScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.UI });
	}

	public create(): void {
		const { width, height } = this.scale;

		// Score-Placeholder
		this.add
			.text(width - 10, 10, "SCORE: 0", {
				fontSize: "14px",
				color: "#ff6600",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setOrigin(1, 0)
			.setDepth(DEPTH.UI);

		// Leben-Placeholder
		this.add
			.text(10, 10, "HP: ■■■■■", {
				fontSize: "14px",
				color: "#ff4444",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setDepth(DEPTH.UI);

		// GameScene-Events lauschen (wird in M1 ausgebaut)
		const gameScene = this.scene.get(SCENE_KEYS.GAME);
		if (gameScene !== null) {
			gameScene.events.on("hero:died", this.onHeroDied, this);
			gameScene.events.on("enemy:killed", this.onEnemyKilled, this);
		}

		// Cleanup on shutdown
		this.events.on("shutdown", () => {
			if (gameScene !== null) {
				gameScene.events.off("hero:died", this.onHeroDied, this);
				gameScene.events.off("enemy:killed", this.onEnemyKilled, this);
			}
		});

		// Positionierung relativ zu height, damit kein TS-Error für unused var
		void height;
	}

	private onHeroDied(_data: unknown): void {
		// Wird in M2 implementiert
	}

	private onEnemyKilled(_data: unknown): void {
		// Wird in M2 implementiert
	}
}
