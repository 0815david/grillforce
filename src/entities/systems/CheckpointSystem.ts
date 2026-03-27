import { SaveManager } from "@/save/SaveManager";
import type Phaser from "phaser";

/**
 * Ein einzelner Checkpoint-Datensatz.
 */
export interface CheckpointData {
	/** Eindeutige ID innerhalb des Levels, z.B. "cp_1", "cp_2" */
	readonly id: string;
	/** Welt-X wo der Spieler nach Aktivierung respawnt */
	readonly spawnX: number;
	/** Welt-Y wo der Spieler nach Aktivierung respawnt */
	readonly spawnY: number;
}

/**
 * Callback — wird aufgerufen wenn ein neuer Checkpoint aktiviert wird.
 * GameScene setzt darüber den Respawn-Punkt.
 */
export type OnCheckpointActivated = (spawnX: number, spawnY: number) => void;

/**
 * CheckpointSystem — verwaltet Grillstationen als Speicherpunkte.
 *
 * - Hält alle Checkpoint-Sprites + deren Daten
 * - Prüft ob ein Checkpoint bereits aktiv ist (aus SaveState geladen)
 * - Aktivierung: Sprite-Frame wechseln, SaveState schreiben, Respawn-Punkt updaten
 * - Sauber entkoppelt von GameScene via Callback
 */
export class CheckpointSystem {
	private readonly levelId: string;
	private readonly onActivated: OnCheckpointActivated;
	private readonly saveManager: SaveManager;

	/** Aktive Checkpoint-ID in dieser Session */
	private activeCheckpointId: string | null = null;

	/** Map: Sprite → CheckpointData */
	private readonly checkpoints = new Map<
		Phaser.Types.Physics.Arcade.SpriteWithStaticBody,
		CheckpointData
	>();

	public constructor(levelId: string, onActivated: OnCheckpointActivated) {
		this.levelId = levelId;
		this.onActivated = onActivated;
		this.saveManager = SaveManager.getInstance();
	}

	/**
	 * Registriert einen Checkpoint-Sprite.
	 * Wenn der Checkpoint bereits im SaveState aktiv ist, wird er sofort aktiviert.
	 */
	public register(
		sprite: Phaser.Types.Physics.Arcade.SpriteWithStaticBody,
		data: CheckpointData,
		savedCheckpointId: string | undefined,
	): void {
		this.checkpoints.set(sprite, data);

		if (savedCheckpointId === data.id) {
			// Bereits gespeicherter Checkpoint — visuell aktiv, aber kein erneutes Speichern
			sprite.setFrame(1);
			this.activeCheckpointId = data.id;
			// Respawn-Punkt setzen ohne SaveState neu zu schreiben
			this.onActivated(data.spawnX, data.spawnY);
		}
	}

	/**
	 * Aktiviert einen Checkpoint: Frame wechseln, SaveState speichern.
	 * Gibt true zurück wenn tatsächlich etwas geändert wurde (war nicht schon aktiv).
	 */
	public activate(sprite: Phaser.Types.Physics.Arcade.SpriteWithStaticBody): boolean {
		const data = this.checkpoints.get(sprite);
		if (data === undefined) {
			return false;
		}
		if (this.activeCheckpointId === data.id) {
			return false; // Schon aktiv — kein Doppel-Save
		}

		// Alten aktiven Checkpoint visuell deaktivieren
		for (const [s, d] of this.checkpoints) {
			if (d.id === this.activeCheckpointId) {
				s.setFrame(0);
			}
		}

		this.activeCheckpointId = data.id;
		sprite.setFrame(1);
		this.onActivated(data.spawnX, data.spawnY);
		this.persistToSave(data.id);
		return true;
	}

	/** Gibt alle registrierten Checkpoint-Sprites zurück (für Overlap-Registrierung). */
	public getSprites(): Phaser.Types.Physics.Arcade.SpriteWithStaticBody[] {
		return [...this.checkpoints.keys()];
	}

	private persistToSave(checkpointId: string): void {
		// Fire-and-forget — async, kein await nötig im Game-Loop
		void this.saveManager.load().then((state) => {
			const updated = {
				...state,
				progress: {
					...state.progress,
					checkpoints: {
						...state.progress.checkpoints,
						[this.levelId]: checkpointId,
					},
				},
				stats: {
					...state.stats,
					totalCheckpointsReached: state.stats.totalCheckpointsReached + 1,
				},
			};
			return this.saveManager.save(updated);
		});
	}
}
