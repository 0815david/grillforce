import { DEPTH, SCENE_KEYS, UI_EVENTS } from "@/config/constants";
import type { LevelCompletePayload } from "@/config/constants";
import {
	CUTSCENE_LEVEL1_OUTRO,
	CUTSCENE_LEVEL2_OUTRO,
	CUTSCENE_LEVEL3_OUTRO,
} from "@/config/cutscenes";
import { TouchControls } from "@/input/TouchControls";
import type { BbqRating } from "@/save/SaveState";
import Phaser from "phaser";

const RATING_LABEL: Record<BbqRating, string> = {
	"well-done": "WELL DONE!",
	medium: "MEDIUM",
	rare: "RARE",
};

const RATING_COLOR: Record<BbqRating, string> = {
	"well-done": "#ff6600",
	medium: "#ffaa00",
	rare: "#aaaaaa",
};

/** Sekunden → "mm:ss" */
function formatTime(seconds: number): string {
	const m = Math.floor(seconds / 60);
	const s = seconds % 60;
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * UIScene — HUD, Touch-Controls.
 * Läuft parallel zur GameScene. Kommuniziert NUR via Events.
 *
 * Empfängt von GameScene:
 *   UI_EVENTS.HP_CHANGED       → { entityId, hp, maxHp }
 *   UI_EVENTS.HEROES_REMAINING → { count }
 *   UI_EVENTS.HERO_CHANGED     → { heroId }
 */
export class UIScene extends Phaser.Scene {
	private touchControls!: TouchControls;

	// ─── HUD-Elemente ────────────────────────────────────────────────────────
	private hpText!: Phaser.GameObjects.Text;
	private heroesText!: Phaser.GameObjects.Text;

	constructor() {
		super({ key: SCENE_KEYS.UI });
	}

	public create(): void {
		const { width } = this.scale;

		// HP-Anzeige links oben
		this.hpText = this.add
			.text(10, 10, "HP: ??", {
				fontSize: "14px",
				color: "#ff4444",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setDepth(DEPTH.UI)
			.setScrollFactor(0);

		// Helden-Rest rechts oben
		this.heroesText = this.add
			.text(width - 10, 10, "HELDEN: ?", {
				fontSize: "14px",
				color: "#ff6600",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setOrigin(1, 0)
			.setDepth(DEPTH.UI)
			.setScrollFactor(0);

		// Touch-Controls
		this.touchControls = new TouchControls(this);

		// Bei Canvas-Resize (Landscape-Rotation, Browser-Resize) Controls neu positionieren
		this.scale.on("resize", () => {
			this.touchControls.resize();
		});

		// GameScene-Events lauschen
		const gameScene = this.scene.get(SCENE_KEYS.GAME);
		if (gameScene !== null) {
			gameScene.events.on(
				UI_EVENTS.HP_CHANGED,
				({ hp, maxHp }: { entityId: number; hp: number; maxHp: number }) => {
					this.updateHpDisplay(hp, maxHp);
				},
			);

			gameScene.events.on(UI_EVENTS.HEROES_REMAINING, ({ count }: { count: number }) => {
				this.heroesText.setText(`HELDEN: ${count}`);
			});

			gameScene.events.on(UI_EVENTS.LEVEL_COMPLETE, (payload: LevelCompletePayload) => {
				this.showLevelCompleteOverlay(payload);
			});
		}

		// Cleanup on shutdown
		this.events.on("shutdown", () => {
			if (gameScene !== null) {
				gameScene.events.off(UI_EVENTS.HP_CHANGED);
				gameScene.events.off(UI_EVENTS.HEROES_REMAINING);
				gameScene.events.off(UI_EVENTS.HERO_CHANGED);
				gameScene.events.off(UI_EVENTS.LEVEL_COMPLETE);
			}
			this.touchControls.destroy();
		});
	}

	// ─── Private Helpers ─────────────────────────────────────────────────────

	private updateHpDisplay(hp: number, maxHp: number): void {
		const filled = Math.round((hp / maxHp) * 5);
		const bar = "■".repeat(filled) + "□".repeat(5 - filled);
		const color = hp <= maxHp * 0.3 ? "#ff2222" : hp <= maxHp * 0.6 ? "#ffaa00" : "#ff4444";
		this.hpText.setText(`HP: ${bar} ${hp}/${maxHp}`);
		this.hpText.setColor(color);
	}

	private showLevelCompleteOverlay(payload: LevelCompletePayload): void {
		const { width, height } = this.scale;
		const cx = width / 2;
		const cy = height / 2;

		// Halbdurchsichtiges Dunkel-Overlay
		const overlay = this.add
			.rectangle(cx, cy, width, height, 0x000000, 0.7)
			.setDepth(DEPTH.UI + 10)
			.setScrollFactor(0);

		// Panel-Hintergrund
		this.add
			.rectangle(cx, cy, 260, 160, 0x1a1a1a, 0.95)
			.setStrokeStyle(2, 0xff6600)
			.setDepth(DEPTH.UI + 11)
			.setScrollFactor(0);

		// Titel
		this.add
			.text(cx, cy - 60, "LEVEL GESCHAFFT!", {
				fontSize: "14px",
				color: "#ffffff",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 12)
			.setScrollFactor(0);

		// BBQ-Rating
		const ratingLabel = RATING_LABEL[payload.rating];
		const ratingColor = RATING_COLOR[payload.rating];
		this.add
			.text(cx, cy - 32, ratingLabel, {
				fontSize: "20px",
				color: ratingColor,
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 4,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 12)
			.setScrollFactor(0);

		// Stats
		const statsLines = [
			`ZEIT:   ${formatTime(payload.timeSeconds)}`,
			`TODE:   ${payload.deaths}`,
			`KILLS:  ${payload.enemiesKilled}`,
		];
		this.add
			.text(cx, cy + 8, statsLines.join("\n"), {
				fontSize: "9px",
				color: "#cccccc",
				fontFamily: "monospace",
				lineSpacing: 4,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 12)
			.setScrollFactor(0);

		// Weiter-Button
		const btn = this.add
			.text(cx, cy + 58, "[ WEITER ]", {
				fontSize: "12px",
				color: "#ff6600",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 12)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });

		btn.on("pointerover", () => btn.setColor("#ffffff"));
		btn.on("pointerout", () => btn.setColor("#ff6600"));
		btn.on("pointerdown", () => {
			overlay.destroy();
			this.scene.stop(SCENE_KEYS.GAME);
			this.scene.stop(SCENE_KEYS.UI);
			const outroMap: Record<string, typeof CUTSCENE_LEVEL1_OUTRO> = {
				level1: CUTSCENE_LEVEL1_OUTRO,
				level2: CUTSCENE_LEVEL2_OUTRO,
				level3: CUTSCENE_LEVEL3_OUTRO,
			};
			const outro = outroMap[payload.levelId] ?? CUTSCENE_LEVEL1_OUTRO;
			this.scene.start(SCENE_KEYS.CUTSCENE, outro);
		});

		// Kamera-Shake als Fanfare
		this.cameras.main.shake(300, 0.008);
	}
}
