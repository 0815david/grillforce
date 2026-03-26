import type { AchievementId, SaveState } from "@/save/SaveState";

export interface AchievementDefinition {
	id: AchievementId;
	name: string;
	description: string;
	/** Wenn gesetzt: progressives Achievement (z.B. 100 Kills) */
	targetProgress?: number;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
	{ id: "first-blood", name: "First Blood", description: "Ersten Feind getötet" },
	{ id: "bbq-master", name: "BBQ Master", description: 'Level mit "Well Done" abgeschlossen' },
	{
		id: "smoke-and-mirrors",
		name: "Smoke & Mirrors",
		description: "Smokey Joe: 10 Feinde mit Nebel betäubt",
		targetProgress: 10,
	},
	{
		id: "vegan-rage",
		name: "Vegan Rage",
		description: "Vegane Bedrohung: 50 Feinde getötet",
		targetProgress: 50,
	},
	{ id: "on-a-roll", name: "On a Roll", description: "5 Kills ohne Schaden" },
	{ id: "kaboom", name: "KABOOM!", description: "Gasflaschen-Kettenreaktion ausgelöst" },
	{
		id: "full-roster",
		name: "Full Roster",
		description: "Alle 4 Helden freigeschaltet",
	},
	{
		id: "grillmaster-legend",
		name: "Grillmaster Legend",
		description: 'Alle Level mit "Well Done" abgeschlossen',
	},
	{
		id: "no-hero-left-behind",
		name: "No Hero Left Behind",
		description: "Spiel ohne einen einzigen Tod durchgespielt",
	},
	{
		id: "bbq-tourist",
		name: "BBQ Tourist",
		description: "Alle 3 Zonen besucht",
	},
	{ id: "neighbor-slayer", name: "Neighbor Slayer", description: '"Der Nachbar" besiegt' },
	{ id: "butcher-buster", name: "Butcher Buster", description: '"The Butcher King" besiegt' },
	{
		id: "smoker-destroyer",
		name: "Smoker Destroyer",
		description: '"Mega-Smoker 3000" besiegt',
	},
	{ id: "all-bosses", name: "All Bosses", description: "Alle 3 Bosse besiegt" },
	{
		id: "kill-counter-100",
		name: "Century Grill",
		description: "100 Feinde insgesamt getötet",
		targetProgress: 100,
	},
	{
		id: "kill-counter-500",
		name: "Mass Griller",
		description: "500 Feinde insgesamt getötet",
		targetProgress: 500,
	},
	{
		id: "speed-griller",
		name: "Speed Griller",
		description: "Level 1 in unter 3 Minuten abgeschlossen",
	},
];

/**
 * AchievementManager — verwaltet Achievement-Zustand auf Basis des SaveState.
 *
 * Kein Singleton — wird von außen mit dem aktuellen SaveState gefüttert.
 * So ist er rein funktional und einfach zu testen.
 */
export class AchievementManager {
	private state: SaveState;
	private readonly onUnlock: (id: AchievementId) => void;

	public constructor(state: SaveState, onUnlock: (id: AchievementId) => void = () => {}) {
		this.state = state;
		this.onUnlock = onUnlock;
	}

	/**
	 * Gibt den aktuellen SaveState zurück (z.B. zum Speichern).
	 */
	public getState(): SaveState {
		return this.state;
	}

	/**
	 * Aktualisiert den internen SaveState (z.B. nach einem Load).
	 */
	public setState(state: SaveState): void {
		this.state = state;
	}

	public isUnlocked(id: AchievementId): boolean {
		return this.state.achievements.unlocked.includes(id);
	}

	public getAll(): AchievementDefinition[] {
		return ACHIEVEMENT_DEFINITIONS;
	}

	public getProgress(id: AchievementId): number {
		return this.state.achievements.progress[id] ?? 0;
	}

	/**
	 * Schaltet ein Achievement direkt frei (ohne Progress-Tracking).
	 * Löst onUnlock-Callback aus wenn neu.
	 */
	public unlock(id: AchievementId): boolean {
		if (this.isUnlocked(id)) {
			return false;
		}

		this.state.achievements.unlocked.push(id);
		this.onUnlock(id);
		return true;
	}

	/**
	 * Inkrementiert den Fortschritt eines progressiven Achievements.
	 * Schaltet automatisch frei wenn targetProgress erreicht.
	 */
	public incrementProgress(id: AchievementId, amount = 1): void {
		if (this.isUnlocked(id)) {
			return;
		}

		const definition = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === id);
		if (definition === undefined || definition.targetProgress === undefined) {
			return;
		}

		const current = this.getProgress(id);
		const next = Math.min(current + amount, definition.targetProgress);
		this.state.achievements.progress[id] = next;

		if (next >= definition.targetProgress) {
			this.unlock(id);
		}
	}

	/**
	 * Anzahl freigeschalteter Achievements.
	 */
	public getUnlockedCount(): number {
		return this.state.achievements.unlocked.length;
	}

	/**
	 * Anteil freigeschalteter Achievements (0.0 – 1.0).
	 */
	public getCompletionRatio(): number {
		const total = ACHIEVEMENT_DEFINITIONS.length;
		if (total === 0) {
			return 0;
		}
		return this.getUnlockedCount() / total;
	}
}
