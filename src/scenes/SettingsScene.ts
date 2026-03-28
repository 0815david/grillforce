import { DEPTH, SCENE_KEYS } from "@/config/constants";
import { AudioManager } from "@/managers/AudioManager";
import { SaveManager } from "@/save/SaveManager";
import Phaser from "phaser";

/**
 * SettingsScene — Einstellungs-Overlay.
 *
 * Erreichbar über MenuScene (direkter Start) oder PauseScene (launch).
 * Persistiert Settings in SaveState via AudioManager + SaveManager.
 *
 * Data-Parameter: { fromPause: boolean }
 *  - fromPause=true → Zurück-Button resumed PauseScene
 *  - fromPause=false → Zurück-Button → MenuScene
 */
export class SettingsScene extends Phaser.Scene {
	private fromPause = false;

	constructor() {
		super({ key: SCENE_KEYS.SETTINGS });
	}

	public init(data: { fromPause?: boolean }): void {
		this.fromPause = data.fromPause ?? false;
	}

	public create(): void {
		const { width, height } = this.scale;
		const cx = width / 2;
		const cy = height / 2;

		const audio = AudioManager.getInstance();

		// Overlay
		this.add
			.rectangle(cx, cy, width, height, 0x000000, 0.7)
			.setDepth(DEPTH.UI + 30)
			.setScrollFactor(0);

		// Panel
		this.add
			.rectangle(cx, cy, 280, 220, 0x1a0e00, 0.97)
			.setStrokeStyle(2, 0xff6600)
			.setDepth(DEPTH.UI + 31)
			.setScrollFactor(0);

		// Titel
		this.add
			.text(cx, cy - 90, "EINSTELLUNGEN", {
				fontSize: "14px",
				color: "#ff6600",
				fontFamily: "monospace",
				fontStyle: "bold",
				stroke: "#000000",
				strokeThickness: 3,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0);

		// Musik-Lautstärke
		this.makeSlider(cx, cy - 44, "MUSIK", audio.getMusicVolume(), (v) => {
			void audio.setMusicVolume(v);
		});

		// SFX-Lautstärke
		this.makeSlider(cx, cy + 8, "SFX", audio.getSfxVolume(), (v) => {
			void audio.setSfxVolume(v);
		});

		// Haptic Toggle
		this.makeHapticToggle(cx, cy + 60, audio);

		// Zurück-Button
		this.makeButton(cx, cy + 90, "[ ZURÜCK ]", () => {
			this.goBack();
		});

		// ESC → Zurück
		this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on("down", () => {
			this.goBack();
		});
	}

	// ─── Private ─────────────────────────────────────────────────────────────

	private goBack(): void {
		if (this.fromPause) {
			// PauseScene wieder aufwecken
			this.scene.resume(SCENE_KEYS.PAUSE);
			this.scene.stop(SCENE_KEYS.SETTINGS);
		} else {
			this.scene.start(SCENE_KEYS.MENU);
		}
	}

	/**
	 * Einfacher horizontaler Slider (5 Stufen: 0 / 0.25 / 0.5 / 0.75 / 1.0).
	 * Touch-tauglich: Klick auf < / > Pfeile.
	 */
	private makeSlider(
		cx: number,
		cy: number,
		label: string,
		initialValue: number,
		onChange: (v: number) => void,
	): void {
		const STEPS = [0, 0.25, 0.5, 0.75, 1.0];
		let stepIdx = STEPS.findIndex((s) => s >= initialValue - 0.01);
		if (stepIdx < 0) {
			stepIdx = STEPS.length - 1;
		}

		// Label
		this.add
			.text(cx - 110, cy, `${label}:`, {
				fontSize: "9px",
				color: "#aaaaaa",
				fontFamily: "monospace",
			})
			.setOrigin(0, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0);

		// Wert-Anzeige (Balken)
		const valueText = this.add
			.text(cx, cy, this.renderBar(stepIdx, STEPS.length), {
				fontSize: "9px",
				color: "#ffffff",
				fontFamily: "monospace",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0);

		const update = (): void => {
			valueText.setText(this.renderBar(stepIdx, STEPS.length));
			onChange(STEPS[stepIdx] ?? 0);
		};

		// Links-Button
		const btnLeft = this.add
			.text(cx - 60, cy, "◀", {
				fontSize: "10px",
				color: "#ff6600",
				fontFamily: "monospace",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });
		btnLeft.on("pointerdown", () => {
			if (stepIdx > 0) {
				stepIdx--;
				update();
			}
		});

		// Rechts-Button
		const btnRight = this.add
			.text(cx + 60, cy, "▶", {
				fontSize: "10px",
				color: "#ff6600",
				fontFamily: "monospace",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });
		btnRight.on("pointerdown", () => {
			if (stepIdx < STEPS.length - 1) {
				stepIdx++;
				update();
			}
		});
	}

	/** Rendert einen ASCII-Balken z.B. "████░░" für 4/6 */
	private renderBar(step: number, total: number): string {
		return "█".repeat(step) + "░".repeat(total - 1 - step);
	}

	/** Haptic-Toggle Zeile */
	private makeHapticToggle(cx: number, cy: number, _audio: AudioManager): void {
		const mgr = SaveManager.getInstance();
		let hapticEnabled = true; // Default — wird async geladen

		const toggleText = this.add
			.text(cx + 20, cy, "[ AN ]", {
				fontSize: "9px",
				color: "#44ff44",
				fontFamily: "monospace",
			})
			.setOrigin(0.5, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });

		// Async-Init
		void mgr.load().then((state) => {
			hapticEnabled = state.settings.hapticEnabled;
			this.updateHapticText(toggleText, hapticEnabled);
		});

		this.add
			.text(cx - 110, cy, "VIBRATION:", {
				fontSize: "9px",
				color: "#aaaaaa",
				fontFamily: "monospace",
			})
			.setOrigin(0, 0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0);

		toggleText.on("pointerdown", () => {
			hapticEnabled = !hapticEnabled;
			this.updateHapticText(toggleText, hapticEnabled);
			void mgr.load().then(async (state) => {
				state.settings.hapticEnabled = hapticEnabled;
				await mgr.save(state);
			});
		});
	}

	private updateHapticText(text: Phaser.GameObjects.Text, enabled: boolean): void {
		text.setText(enabled ? "[ AN ]" : "[ AUS ]");
		text.setColor(enabled ? "#44ff44" : "#ff4444");
	}

	private makeButton(x: number, y: number, label: string, onClick: () => void): void {
		const btn = this.add
			.text(x, y, label, {
				fontSize: "11px",
				color: "#cccccc",
				fontFamily: "monospace",
				stroke: "#000000",
				strokeThickness: 2,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI + 32)
			.setScrollFactor(0)
			.setInteractive({ useHandCursor: true });

		btn.on("pointerover", () => btn.setColor("#ff6600"));
		btn.on("pointerout", () => btn.setColor("#cccccc"));
		btn.on("pointerdown", onClick);
	}
}
