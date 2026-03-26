import type { HeroId } from "@/config/constants";

// Schema-Version — bei Breaking Changes inkrementieren und Migration schreiben
export const SAVE_STATE_VERSION = 1;

export const SAVE_KEY = "grillforce_save";

// Achievement-IDs als Union Type
export type AchievementId =
	| "first-blood"
	| "bbq-master"
	| "smoke-and-mirrors"
	| "vegan-rage"
	| "on-a-roll"
	| "kaboom"
	| "full-roster"
	| "grillmaster-legend"
	| "no-hero-left-behind"
	| "bbq-tourist"
	| "neighbor-slayer"
	| "butcher-buster"
	| "smoker-destroyer"
	| "all-bosses"
	| "kill-counter-100"
	| "kill-counter-500"
	| "speed-griller";

export type BbqRating = "rare" | "medium" | "well-done";

export interface ProgressState {
	currentLevel: string;
	completedLevels: string[];
	checkpoints: Record<string, string>;
	bbqRatings: Record<string, BbqRating | null>;
}

export interface HeroStats {
	kills: number;
	deaths: number;
	playTimeSeconds: number;
}

export interface HeroesState {
	unlockedHeroes: HeroId[];
	lastPlayedHero: HeroId;
	heroStats: Partial<Record<HeroId, HeroStats>>;
}

export interface AchievementsState {
	unlocked: AchievementId[];
	progress: Partial<Record<AchievementId, number>>;
}

export interface GlobalStats {
	totalKills: number;
	totalDeaths: number;
	totalPlayTimeSeconds: number;
	totalExplosions: number;
	totalCheckpointsReached: number;
	gamesStarted: number;
}

export interface SettingsState {
	musicVolume: number;
	sfxVolume: number;
	hapticEnabled: boolean;
	showFps: boolean;
}

export interface SaveState {
	version: number;
	lastSaved: string;
	progress: ProgressState;
	heroes: HeroesState;
	achievements: AchievementsState;
	stats: GlobalStats;
	settings: SettingsState;
}

export const DEFAULT_SAVE_STATE: SaveState = {
	version: SAVE_STATE_VERSION,
	lastSaved: new Date().toISOString(),
	progress: {
		currentLevel: "level1",
		completedLevels: [],
		checkpoints: {},
		bbqRatings: {
			level1: null,
			level2: null,
			level3: null,
		},
	},
	heroes: {
		unlockedHeroes: ["grillmeister"],
		lastPlayedHero: "grillmeister",
		heroStats: {},
	},
	achievements: {
		unlocked: [],
		progress: {},
	},
	stats: {
		totalKills: 0,
		totalDeaths: 0,
		totalPlayTimeSeconds: 0,
		totalExplosions: 0,
		totalCheckpointsReached: 0,
		gamesStarted: 0,
	},
	settings: {
		musicVolume: 0.7,
		sfxVolume: 1.0,
		hapticEnabled: true,
		showFps: false,
	},
};
