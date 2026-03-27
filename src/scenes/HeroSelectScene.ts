import { DEPTH, HERO_IDS, SCENE_KEYS } from "@/config/constants";
import type { HeroId } from "@/config/constants";
import { CUTSCENE_LEVEL1_INTRO } from "@/config/cutscenes";
import { HERO_DEFINITIONS } from "@/entities/heroes/index";
import { SaveManager } from "@/save/SaveManager";
import Phaser from "phaser";

/**
 * HeroSelectScene — Held-Auswahl vor dem Spielstart.
 *
 * Lädt den SaveState und zeigt alle 4 Helden als interaktive Karten.
 * Freigeschaltete Helden sind wählbar; gesperrte werden ausgegraut mit
 * einem Schloss-Icon und dem Hinweis welches Level freischaltet.
 *
 * Nach Auswahl: merkt den gewählten Helden im SaveState (lastPlayedHero)
 * und startet die Level-1-Cutscene → GameScene.
 */
export class HeroSelectScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.HERO_SELECT });
	}

	public create(): void {
		const { width, height } = this.scale;
		const cx = width / 2;

		// Hintergrund
		this.add.rectangle(0, 0, width, height, 0x1a0a00).setOrigin(0, 0);

		// Titel
		this.add
			.text(cx, height * 0.1, "HELD WÄHLEN", {
				fontSize: "28px",
				color: "#ff6600",
				fontFamily: "monospace",
				fontStyle: "bold",
				stroke: "#000000",
				strokeThickness: 5,
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI);

		// SaveState laden und Karten aufbauen
		void SaveManager.getInstance()
			.load()
			.then((state) => {
				this.buildHeroCards(state.heroes.unlockedHeroes);
			});
	}

	// ─── Private Helpers ─────────────────────────────────────────────────────

	private buildHeroCards(unlockedHeroes: HeroId[]): void {
		const { width, height } = this.scale;
		const cx = width / 2;

		const heroOrder: HeroId[] = [
			HERO_IDS.GRILLMEISTER,
			HERO_IDS.SMOKEY_JOE,
			HERO_IDS.VEGANE_BEDROHUNG,
			HERO_IDS.BBQ_BARONIN,
		];

		const CARD_W = 130;
		const CARD_H = 160;
		const GAP = 16;
		const totalW = heroOrder.length * CARD_W + (heroOrder.length - 1) * GAP;
		const startX = cx - totalW / 2;
		const cardY = height * 0.48;

		/** Welches Level schaltet welchen Helden frei */
		const unlockHint: Partial<Record<HeroId, string>> = {
			[HERO_IDS.SMOKEY_JOE]: "Level 1 abschließen",
			[HERO_IDS.VEGANE_BEDROHUNG]: "Level 2 abschließen",
			[HERO_IDS.BBQ_BARONIN]: "Level 3 abschließen",
		};

		/** Farbe pro Held (Akzent) */
		const heroColor: Record<HeroId, number> = {
			[HERO_IDS.GRILLMEISTER]: 0xff6600,
			[HERO_IDS.SMOKEY_JOE]: 0x607d8b,
			[HERO_IDS.VEGANE_BEDROHUNG]: 0x4caf50,
			[HERO_IDS.BBQ_BARONIN]: 0xffd54f,
		};

		for (let i = 0; i < heroOrder.length; i++) {
			const heroId = heroOrder[i];
			if (heroId === undefined) {
				continue;
			}
			const def = HERO_DEFINITIONS[heroId];
			const isUnlocked = unlockedHeroes.includes(heroId);
			const cardX = startX + i * (CARD_W + GAP) + CARD_W / 2;
			const accentColor = heroColor[heroId];

			this.buildCard(
				heroId,
				def.name,
				def.description,
				def.specialName,
				cardX,
				cardY,
				CARD_W,
				CARD_H,
				isUnlocked,
				accentColor,
				unlockHint[heroId],
			);
		}

		// Zurück-Button
		const backBtn = this.add
			.text(cx, height * 0.88, "[ ZURÜCK ]", {
				fontSize: "14px",
				color: "#aaaaaa",
				fontFamily: "monospace",
			})
			.setOrigin(0.5)
			.setDepth(DEPTH.UI)
			.setInteractive({ useHandCursor: true });

		backBtn.on("pointerover", () => backBtn.setColor("#ffffff"));
		backBtn.on("pointerout", () => backBtn.setColor("#aaaaaa"));
		backBtn.on("pointerdown", () => {
			this.scene.start(SCENE_KEYS.MENU);
		});
	}

	private buildCard(
		heroId: HeroId,
		name: string,
		description: string,
		specialName: string,
		cx: number,
		cy: number,
		cardW: number,
		cardH: number,
		isUnlocked: boolean,
		accentColor: number,
		lockHint?: string,
	): void {
		const depth = DEPTH.UI;
		const alpha = isUnlocked ? 1 : 0.38;

		// Karten-Hintergrund
		const bg = this.add
			.rectangle(cx, cy, cardW, cardH, 0x2a1500, 0.92)
			.setStrokeStyle(2, isUnlocked ? accentColor : 0x444444)
			.setDepth(depth)
			.setAlpha(alpha);

		// Held-Name
		this.add
			.text(cx, cy - cardH / 2 + 14, name, {
				fontSize: "9px",
				color: isUnlocked ? `#${accentColor.toString(16).padStart(6, "0")}` : "#666666",
				fontFamily: "monospace",
				fontStyle: "bold",
				wordWrap: { width: cardW - 8 },
				align: "center",
			})
			.setOrigin(0.5, 0)
			.setDepth(depth + 1)
			.setAlpha(alpha);

		// Beschreibung
		this.add
			.text(cx, cy - 10, description, {
				fontSize: "7px",
				color: "#cccccc",
				fontFamily: "monospace",
				wordWrap: { width: cardW - 10 },
				align: "center",
			})
			.setOrigin(0.5)
			.setDepth(depth + 1)
			.setAlpha(alpha);

		// Spezial-Label
		this.add
			.text(cx, cy + 34, `SPEZIAL:\n${specialName}`, {
				fontSize: "7px",
				color: isUnlocked ? "#ffaa44" : "#555555",
				fontFamily: "monospace",
				align: "center",
			})
			.setOrigin(0.5)
			.setDepth(depth + 1)
			.setAlpha(alpha);

		if (isUnlocked) {
			// Klickbar — Hover-Effekt + Auswahl
			bg.setInteractive({ useHandCursor: true });

			bg.on("pointerover", () => {
				bg.setFillStyle(0x3a2500, 0.98);
				bg.setStrokeStyle(3, accentColor);
			});
			bg.on("pointerout", () => {
				bg.setFillStyle(0x2a1500, 0.92);
				bg.setStrokeStyle(2, accentColor);
			});
			bg.on("pointerdown", () => {
				this.selectHero(heroId);
			});

			// Auswahl-Button unten in der Karte
			const btn = this.add
				.text(cx, cy + cardH / 2 - 18, "[ SPIELEN ]", {
					fontSize: "8px",
					color: "#ffffff",
					fontFamily: "monospace",
					backgroundColor: `#${accentColor.toString(16).padStart(6, "0")}`,
					padding: { x: 6, y: 3 },
				})
				.setOrigin(0.5)
				.setDepth(depth + 2)
				.setInteractive({ useHandCursor: true });

			btn.on("pointerover", () =>
				btn.setStyle({
					color: `#${accentColor.toString(16).padStart(6, "0")}`,
					backgroundColor: "#ffffff",
				}),
			);
			btn.on("pointerout", () =>
				btn.setStyle({
					color: "#ffffff",
					backgroundColor: `#${accentColor.toString(16).padStart(6, "0")}`,
				}),
			);
			btn.on("pointerdown", () => {
				this.selectHero(heroId);
			});
		} else {
			// Gesperrt — Schloss + Hinweis
			this.add
				.text(cx, cy - 28, "🔒", {
					fontSize: "20px",
				})
				.setOrigin(0.5)
				.setDepth(depth + 2);

			if (lockHint !== undefined) {
				this.add
					.text(cx, cy + cardH / 2 - 22, lockHint, {
						fontSize: "6px",
						color: "#888888",
						fontFamily: "monospace",
						wordWrap: { width: cardW - 8 },
						align: "center",
					})
					.setOrigin(0.5)
					.setDepth(depth + 2);
			}
		}
	}

	/**
	 * Held auswählen — SaveState aktualisieren, Cutscene starten.
	 * Der gewählte Held wird als `lastPlayedHero` gespeichert.
	 * GameScene liest `lastPlayedHero` beim Start aus dem SaveState.
	 */
	private selectHero(heroId: HeroId): void {
		void SaveManager.getInstance()
			.load()
			.then((state) => {
				return SaveManager.getInstance().save({
					...state,
					heroes: {
						...state.heroes,
						lastPlayedHero: heroId,
					},
				});
			})
			.then(() => {
				this.scene.start(SCENE_KEYS.CUTSCENE, CUTSCENE_LEVEL1_INTRO);
			});
	}
}
