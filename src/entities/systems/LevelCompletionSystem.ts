import type { LevelCompletePayload } from "@/config/constants";
import { UI_EVENTS } from "@/config/constants";
import { SaveManager } from "@/save/SaveManager";
import type { BbqRating } from "@/save/SaveState";
import type Phaser from "phaser";

/**
 * Berechnet BBQ-Rating anhand von Spielleistung.
 *
 * Well Done  = unter 3 Minuten, max. 2 Tode, alle Gegner getötet
 * Medium     = unter 6 Minuten, max. 5 Tode
 * Rare       = alles andere (aber Level geschafft — hey, Respekt!)
 */
function computeRating(timeSeconds: number, deaths: number, enemiesKilled: number): BbqRating {
	const allKilled = enemiesKilled >= EXPECTED_ENEMY_COUNT;
	if (timeSeconds < 180 && deaths <= 2 && allKilled) {
		return "well-done";
	}
	if (timeSeconds < 360 && deaths <= 5) {
		return "medium";
	}
	return "rare";
}

/** Erwartete Gegneranzahl in Level 1 — muss mit spawnEnemies() übereinstimmen */
const EXPECTED_ENEMY_COUNT = 15;

/**
 * LevelCompletionSystem — tracked Kills, Tode, Zeit und triggert Level-Abschluss.
 *
 * - Zählt Gegner-Kills und Spieler-Tode eigenständig
 * - Startet beim Erstellen die Spielzeit-Uhr
 * - `complete()` berechnet Rating, schreibt SaveState, emittet UI_EVENTS.LEVEL_COMPLETE
 * - Einmalig — nach erstem Abschluss ignoriert es weitere Aufrufe
 */
export class LevelCompletionSystem {
	private readonly levelId: string;
	private readonly sceneEvents: Phaser.Events.EventEmitter;
	private readonly saveManager: SaveManager;

	private enemiesKilled = 0;
	private deaths = 0;
	private readonly startTime: number;
	private completed = false;

	public constructor(levelId: string, sceneEvents: Phaser.Events.EventEmitter) {
		this.levelId = levelId;
		this.sceneEvents = sceneEvents;
		this.saveManager = SaveManager.getInstance();
		this.startTime = Date.now();
	}

	/** Einen Gegner-Kill registrieren */
	public registerKill(): void {
		this.enemiesKilled++;
	}

	/** Einen Spieler-Tod registrieren */
	public registerDeath(): void {
		this.deaths++;
	}

	/**
	 * Level als abgeschlossen markieren.
	 * Berechnet Rating, speichert in SaveState, emittet LEVEL_COMPLETE.
	 * Mehrfachaufrufe werden ignoriert.
	 */
	public complete(): void {
		if (this.completed) {
			return;
		}
		this.completed = true;

		const timeSeconds = Math.floor((Date.now() - this.startTime) / 1000);
		const rating = computeRating(timeSeconds, this.deaths, this.enemiesKilled);

		const payload: LevelCompletePayload = {
			levelId: this.levelId,
			rating,
			enemiesKilled: this.enemiesKilled,
			deaths: this.deaths,
			timeSeconds,
		};

		this.persistToSave(rating);
		this.sceneEvents.emit(UI_EVENTS.LEVEL_COMPLETE, payload);
	}

	private persistToSave(rating: BbqRating): void {
		void this.saveManager.load().then((state) => {
			const alreadyCompleted = state.progress.completedLevels.includes(this.levelId);
			const existingRating = state.progress.bbqRatings[this.levelId] ?? null;

			// Rating nur upgraden, nie downgraden
			const ratingOrder: BbqRating[] = ["rare", "medium", "well-done"];
			const newRatingBetter =
				existingRating === null ||
				ratingOrder.indexOf(rating) > ratingOrder.indexOf(existingRating);

			const updated = {
				...state,
				progress: {
					...state.progress,
					completedLevels: alreadyCompleted
						? state.progress.completedLevels
						: [...state.progress.completedLevels, this.levelId],
					bbqRatings: {
						...state.progress.bbqRatings,
						[this.levelId]: newRatingBetter ? rating : existingRating,
					},
				},
			};
			return this.saveManager.save(updated);
		});
	}
}
