import { DEPTH, SCENE_KEYS } from "@/config/constants";
import type { CutsceneLine, CutscenePayload, SceneKey } from "@/config/constants";
import Phaser from "phaser";

const BOX_WIDTH = 440;
const BOX_HEIGHT = 110;
const PORTRAIT_SIZE = 72;
const PADDING = 16;
const FONT = "monospace";

/**
 * CutsceneScene — Zwischen-Screen mit Textbox + optionalem Charakter-Portrait.
 *
 * Wird via `this.scene.start(SCENE_KEYS.CUTSCENE, payload: CutscenePayload)`
 * gestartet. Startet nach dem letzten Dialog-Beat die `nextScene` aus dem Payload.
 *
 * Navigation: Space / Klick → weiter (oder Tipp-Animation abkürzen)
 * Enter / Escape → alles überspringen (springt direkt zur nextScene)
 */
export class CutsceneScene extends Phaser.Scene {
	private lines: CutsceneLine[] = [];
	private nextScene: SceneKey = SCENE_KEYS.MENU;
	private nextSceneData: Record<string, unknown> = {};
	private launchScenes: SceneKey[] = [];
	private currentIndex = 0;

	// Game-Objects die pro Zeile neu gebaut werden
	private portraitBox?: Phaser.GameObjects.Rectangle;
	private portraitImage?: Phaser.GameObjects.Image;
	private speakerText?: Phaser.GameObjects.Text;
	private bodyText?: Phaser.GameObjects.Text;
	private continueHint?: Phaser.GameObjects.Text;
	private tweenRef?: Phaser.Tweens.Tween;

	// Tipp-Animation
	private fullText = "";
	private typingTimer?: Phaser.Time.TimerEvent;
	private isTyping = false;

	constructor() {
		super({ key: SCENE_KEYS.CUTSCENE });
	}

	public init(data: CutscenePayload): void {
		this.lines = data.lines;
		this.nextScene = data.nextScene;
		this.nextSceneData = data.nextSceneData ?? {};
		this.launchScenes = data.launchScenes ?? [];
		this.currentIndex = 0;
	}

	public create(): void {
		const { width, height } = this.scale;

		// Schwarzer Hintergrund
		this.add.rectangle(width / 2, height / 2, width, height, 0x000000).setDepth(0);

		// Subtile Retro-Scanlines
		this.createScanlines(width, height);

		// Textbox-Panel unten
		this.buildTextboxContainer(width, height);

		// Input
		this.input.keyboard?.on("keydown-SPACE", () => {
			this.advance();
		});
		this.input.keyboard?.on("keydown-ENTER", () => {
			this.skipAll();
		});
		this.input.keyboard?.on("keydown-ESC", () => {
			this.skipAll();
		});
		this.input.on("pointerdown", () => {
			this.advance();
		});

		// Erste Zeile anzeigen
		this.showLine(this.currentIndex);
	}

	// ─── Navigation ──────────────────────────────────────────────────────────

	private advance(): void {
		if (this.isTyping) {
			// Tipp-Animation abkürzen → ganzen Text sofort zeigen
			this.finishTyping();
			return;
		}
		this.currentIndex++;
		if (this.currentIndex >= this.lines.length) {
			this.finish();
		} else {
			this.showLine(this.currentIndex);
		}
	}

	private skipAll(): void {
		this.typingTimer?.remove();
		this.finish();
	}

	private finish(): void {
		this.cameras.main.fadeOut(400, 0, 0, 0);
		this.cameras.main.once("camerafadeoutcomplete", () => {
			this.scene.start(this.nextScene, this.nextSceneData);
			for (const key of this.launchScenes) {
				this.scene.launch(key);
			}
		});
	}

	// ─── Zeile anzeigen ──────────────────────────────────────────────────────

	private showLine(index: number): void {
		const line = this.lines[index];
		if (line === undefined) {
			this.finish();
			return;
		}

		this.updatePortrait(line);
		this.updateSpeaker(line.speaker);
		this.startTyping(line.text);

		// Fortschritts-Dots informieren
		this.events.emit("cutscene:linechanged", index);

		// "Weiter"-Hint ausblenden während getippt wird
		this.continueHint?.setAlpha(0);
	}

	private updatePortrait(line: CutsceneLine): void {
		// Portrait-Bild: entweder Textur oder farbiges Platzhalter-Rect
		if (line.portrait !== undefined && this.textures.exists(line.portrait)) {
			this.portraitImage?.setTexture(line.portrait).setVisible(true);
			this.portraitBox?.setVisible(false);
		} else if (line.speaker !== "") {
			// Kein Portrait-Asset → farbiges Initialen-Rect
			this.portraitBox?.setVisible(true);
			this.portraitImage?.setVisible(false);
		} else {
			// Erzähler → kein Portrait
			this.portraitBox?.setVisible(false);
			this.portraitImage?.setVisible(false);
		}
	}

	private updateSpeaker(speaker: string): void {
		this.speakerText?.setText(speaker !== "" ? `[${speaker.toUpperCase()}]` : "");
	}

	private startTyping(text: string): void {
		this.fullText = text;
		this.isTyping = true;
		this.bodyText?.setText("");
		let charIndex = 0;

		this.typingTimer?.remove();
		this.typingTimer = this.time.addEvent({
			delay: 28,
			repeat: text.length - 1,
			callback: () => {
				charIndex++;
				this.bodyText?.setText(text.slice(0, charIndex));
				if (charIndex >= text.length) {
					this.finishTyping();
				}
			},
		});
	}

	private finishTyping(): void {
		this.typingTimer?.remove();
		this.isTyping = false;
		this.bodyText?.setText(this.fullText);
		// "Weiter"-Hint einblenden mit Blink-Tween
		this.continueHint?.setAlpha(1);
		if (this.tweenRef !== undefined) {
			this.tweenRef.resume();
		}
	}

	// ─── UI aufbauen ─────────────────────────────────────────────────────────

	private buildTextboxContainer(width: number, height: number): void {
		const boxX = width / 2;
		const boxY = height - BOX_HEIGHT / 2 - PADDING;

		// Panel-Hintergrund
		this.add
			.rectangle(boxX, boxY, BOX_WIDTH, BOX_HEIGHT, 0x111111, 0.92)
			.setStrokeStyle(2, 0xff6600)
			.setDepth(DEPTH.UI);

		// Portrait-Bereich links
		const portraitX = boxX - BOX_WIDTH / 2 + PORTRAIT_SIZE / 2 + PADDING;
		const portraitY = boxY;

		this.portraitBox = this.add
			.rectangle(portraitX, portraitY, PORTRAIT_SIZE, PORTRAIT_SIZE, 0x333333, 1)
			.setStrokeStyle(1, 0xff6600)
			.setDepth(DEPTH.UI + 1);

		this.portraitImage = this.add
			.image(portraitX, portraitY, "__DEFAULT")
			.setDisplaySize(PORTRAIT_SIZE, PORTRAIT_SIZE)
			.setDepth(DEPTH.UI + 1)
			.setVisible(false);

		// Text-Bereich rechts vom Portrait
		const textX = portraitX + PORTRAIT_SIZE / 2 + PADDING;
		const textWidth = BOX_WIDTH - PORTRAIT_SIZE - PADDING * 3;

		this.speakerText = this.add
			.text(textX, boxY - BOX_HEIGHT / 2 + PADDING, "", {
				fontSize: "9px",
				color: "#ff6600",
				fontFamily: FONT,
			})
			.setDepth(DEPTH.UI + 2);

		this.bodyText = this.add
			.text(textX, boxY - BOX_HEIGHT / 2 + PADDING + 18, "", {
				fontSize: "11px",
				color: "#eeeeee",
				fontFamily: FONT,
				wordWrap: { width: textWidth },
				lineSpacing: 4,
			})
			.setDepth(DEPTH.UI + 2);

		// "Weiter"-Hint rechts unten (blinkt)
		this.continueHint = this.add
			.text(boxX + BOX_WIDTH / 2 - PADDING, boxY + BOX_HEIGHT / 2 - PADDING, "▶", {
				fontSize: "10px",
				color: "#ff6600",
				fontFamily: FONT,
			})
			.setOrigin(1, 1)
			.setAlpha(0)
			.setDepth(DEPTH.UI + 2);

		this.tweenRef = this.tweens.add({
			targets: this.continueHint,
			alpha: { from: 1, to: 0 },
			duration: 500,
			yoyo: true,
			repeat: -1,
			paused: true,
		});

		// Fortschritts-Punkte
		this.buildProgressDots(boxX, boxY, BOX_HEIGHT);
	}

	private buildProgressDots(boxX: number, boxY: number, boxH: number): void {
		const dotY = boxY - boxH / 2 - 8;
		const total = this.lines.length;
		const spacing = 10;
		const startX = boxX - ((total - 1) * spacing) / 2;

		for (let i = 0; i < total; i++) {
			const dot = this.add
				.circle(startX + i * spacing, dotY, 3, i === 0 ? 0xff6600 : 0x444444)
				.setDepth(DEPTH.UI + 2);

			// Dot-Update bei jedem Advance — via Lambda über Index fangen
			const capturedI = i;
			this.events.on("cutscene:linechanged", (idx: number) => {
				dot.setFillStyle(capturedI <= idx ? 0xff6600 : 0x444444);
			});
		}
	}

	private createScanlines(width: number, height: number): void {
		const graphics = this.add.graphics().setDepth(1).setAlpha(0.06);
		graphics.fillStyle(0x000000);
		for (let y = 0; y < height; y += 4) {
			graphics.fillRect(0, y, width, 1);
		}
		// Vignette-artige Abdunkelung an den Rändern
		const vignette = this.add.graphics().setDepth(2).setAlpha(0.35);
		vignette.fillStyle(0x000000);
		vignette.fillRect(0, 0, 40, height);
		vignette.fillRect(width - 40, 0, 40, height);
	}
}
