import { HERO_IDS } from "@/config/constants";
import type { HeroId } from "@/config/constants";
import type { IEventEmitter } from "@/entities/systems/IEventEmitter";

/**
 * Event-Namen für das Respawn-System.
 * Werden via scene.events emittet.
 */
export const RESPAWN_EVENTS = {
	/** Payload: { heroId: HeroId, spawnX: number, spawnY: number } */
	HERO_SPAWNED: "respawn:hero_spawned",
	/** Payload: { heroId: HeroId } */
	HERO_DIED: "respawn:hero_died",
	/** Kein Payload — alle Leben aufgebraucht */
	GAME_OVER: "respawn:game_over",
} as const;

/**
 * RespawnSystem — verwaltet den Helden-Wechsel-Loop.
 *
 * BroForce-Mechanik:
 *   Spieler stirbt → Leben -1 → zufälliger Held aus Pool spawnt am Checkpoint
 *   Pool leer → nächste Helden-Runde mit denselben (Pool wird aufgefüllt)
 *   Leben = 0 → GAME_OVER
 *
 * Helden-Pool und Leben sind entkoppelt:
 *   - Pool: welche Held-Typen verfügbar sind (aus M4 freigeschaltet)
 *   - Leben: wie oft der Spieler noch sterben darf
 *
 * Bewusst stateless bzgl. Phaser — bekommt events übergeben.
 */
export class RespawnSystem {
	/** Alle freigeschalteten Held-Typen (nie reduziert bis M4) */
	private readonly heroPool: HeroId[];
	/** Aktuelle Runde: noch nicht gespielte Helden dieser Runde */
	private currentRound: HeroId[];
	private currentHeroId: HeroId;
	private lives: number;
	private spawnX: number;
	private spawnY: number;

	public constructor(
		private readonly events: IEventEmitter,
		initialHeroes: HeroId[],
		spawnX: number,
		spawnY: number,
		initialLives = 5,
	) {
		if (initialHeroes.length === 0) {
			throw new Error("RespawnSystem: mindestens ein Held muss verfügbar sein");
		}
		this.heroPool = [...initialHeroes];
		this.currentRound = [...initialHeroes];
		this.spawnX = spawnX;
		this.spawnY = spawnY;
		this.lives = initialLives;

		// Erster Held = immer der Grillmeister wenn vorhanden, sonst zufällig
		this.currentHeroId = this.heroPool.includes(HERO_IDS.GRILLMEISTER)
			? HERO_IDS.GRILLMEISTER
			: (this.heroPool[0] ?? HERO_IDS.GRILLMEISTER);

		// Ersten Helden aus der aktuellen Runde entfernen
		this.currentRound = this.currentRound.filter((id) => id !== this.currentHeroId);
	}

	/** Gibt den aktuell spielbaren Held zurück. */
	public getCurrentHeroId(): HeroId {
		return this.currentHeroId;
	}

	/**
	 * Gibt zurück wie viele Leben noch übrig sind.
	 * Wird im HUD als Helden-Anzahl angezeigt.
	 */
	public getRemainingCount(): number {
		return this.lives;
	}

	/**
	 * Wird aufgerufen wenn der aktuelle Held stirbt.
	 * Leben -1, nächster Held spawnt. Bei 0 Leben → GAME_OVER.
	 */
	public onCurrentHeroDied(): void {
		this.events.emit(RESPAWN_EVENTS.HERO_DIED, { heroId: this.currentHeroId });

		this.lives--;

		if (this.lives <= 0) {
			this.events.emit(RESPAWN_EVENTS.GAME_OVER);
			return;
		}

		// Runde auffrischen wenn alle Helden dieser Runde gespielt wurden
		if (this.currentRound.length === 0) {
			this.currentRound = [...this.heroPool];
		}

		// Zufälligen nächsten Helden aus der aktuellen Runde wählen
		const nextIndex = Math.floor(Math.random() * this.currentRound.length);
		this.currentHeroId =
			this.currentRound[nextIndex] ?? this.currentRound[0] ?? HERO_IDS.GRILLMEISTER;
		this.currentRound = this.currentRound.filter((id) => id !== this.currentHeroId);

		this.events.emit(RESPAWN_EVENTS.HERO_SPAWNED, {
			heroId: this.currentHeroId,
			spawnX: this.spawnX,
			spawnY: this.spawnY,
		});
	}

	/**
	 * Aktualisiert den Spawn-Punkt (z.B. nach Checkpoint-Aktivierung).
	 */
	public setSpawnPoint(x: number, y: number): void {
		this.spawnX = x;
		this.spawnY = y;
	}

	/**
	 * Fügt einen Helden zum Pool hinzu (z.B. aus geretteten Gefangenen — M4).
	 * Auch zur aktuellen Runde hinzufügen damit er sofort spielbar ist.
	 */
	public addHero(heroId: HeroId): void {
		if (!this.heroPool.includes(heroId)) {
			this.heroPool.push(heroId);
			this.currentRound.push(heroId);
		}
	}
}
