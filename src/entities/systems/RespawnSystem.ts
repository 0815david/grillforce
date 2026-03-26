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
 * Core-Feature von GrillForce (BroForce-Mechanik):
 *   Spieler stirbt → zufälliger verfügbarer Held spawnt
 *   Alle Helden tot → GAME_OVER
 *
 * Bewusst stateless bzgl. Phaser — bekommt events übergeben.
 */
export class RespawnSystem {
	private availableHeroes: HeroId[];
	private currentHeroId: HeroId;
	private spawnX: number;
	private spawnY: number;

	public constructor(
		private readonly events: IEventEmitter,
		initialHeroes: HeroId[],
		spawnX: number,
		spawnY: number,
	) {
		if (initialHeroes.length === 0) {
			throw new Error("RespawnSystem: mindestens ein Held muss verfügbar sein");
		}
		this.availableHeroes = [...initialHeroes];
		this.spawnX = spawnX;
		this.spawnY = spawnY;

		// Erster Held = immer der Grillmeister wenn vorhanden, sonst zufällig
		this.currentHeroId = this.availableHeroes.includes(HERO_IDS.GRILLMEISTER)
			? HERO_IDS.GRILLMEISTER
			: (this.availableHeroes[0] ?? HERO_IDS.GRILLMEISTER);
	}

	/** Gibt den aktuell spielbaren Held zurück. */
	public getCurrentHeroId(): HeroId {
		return this.currentHeroId;
	}

	/** Gibt zurück wie viele Helden noch verfügbar sind. */
	public getRemainingCount(): number {
		return this.availableHeroes.length;
	}

	/**
	 * Wird aufgerufen wenn der aktuelle Held stirbt.
	 * Wählt zufällig einen der verbleibenden Helden aus und emittet Events.
	 */
	public onCurrentHeroDied(): void {
		this.events.emit(RESPAWN_EVENTS.HERO_DIED, { heroId: this.currentHeroId });

		// Toten Helden aus der Liste entfernen
		this.availableHeroes = this.availableHeroes.filter((id) => id !== this.currentHeroId);

		if (this.availableHeroes.length === 0) {
			this.events.emit(RESPAWN_EVENTS.GAME_OVER);
			return;
		}

		// Zufälligen nächsten Helden wählen (BroForce-Mechanik)
		const nextIndex = Math.floor(Math.random() * this.availableHeroes.length);
		this.currentHeroId =
			this.availableHeroes[nextIndex] ?? this.availableHeroes[0] ?? HERO_IDS.GRILLMEISTER;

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
	 * Fügt einen Helden zum verfügbaren Pool hinzu (z.B. aus geretteten Gefangenen — M4).
	 */
	public addHero(heroId: HeroId): void {
		if (!this.availableHeroes.includes(heroId)) {
			this.availableHeroes.push(heroId);
		}
	}
}
