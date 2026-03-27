import type { CutscenePayload } from "@/config/constants";
import { SCENE_KEYS } from "@/config/constants";

/**
 * Alle Cutscene-Payloads des Spiels.
 *
 * Einstieg Level 1  → CUTSCENE_LEVEL1_INTRO
 * Abschluss Level 1 → CUTSCENE_LEVEL1_OUTRO  (nach Level-Complete-Overlay)
 * Einstieg Level 2  → CUTSCENE_LEVEL2_INTRO
 * Abschluss Level 2 → CUTSCENE_LEVEL2_OUTRO
 * Einstieg Level 3  → CUTSCENE_LEVEL3_INTRO
 * Abschluss Level 3 → CUTSCENE_LEVEL3_OUTRO
 *
 * Dialoge aus STORY.md — maximal 2-3 Zeilen pro Beat, absurd-trocken.
 */

export const CUTSCENE_LEVEL1_INTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.GAME,
	nextSceneData: { levelId: "level1" },
	launchScenes: [SCENE_KEYS.UI],
	lines: [
		{
			speaker: "",
			text: "Das Große Grillmahl. Einmal im Jahr.\nDer Grill brennt seit 1987 ohne Unterbrechung.",
		},
		{
			speaker: "",
			text: "Dieses Jahr wollte jemand den Grill ausmachen.",
		},
		{
			speaker: "",
			text: "Das war ein Fehler.",
		},
		{
			speaker: "KARL (Der Nachbar)",
			text: "Das ist eine Ruhestörung. Ich habe das beim Amt gemeldet.",
		},
		{
			speaker: "GRILLMEISTER",
			text: "Du hast das Amt angerufen.\nDas Amt hat aufgelegt.",
		},
		{
			speaker: "",
			text: "Karl sagt nichts. Er dreht den Gartenschlauch auf.",
		},
	],
};

export const CUTSCENE_LEVEL2_INTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.GAME,
	nextSceneData: { levelId: "level2" },
	launchScenes: [SCENE_KEYS.UI],
	lines: [
		{
			speaker: "ZUNFT-HERALD",
			text: "HALT! Ihr betretet das Territorium der Ewigen Metzgerzunft!\nEuer Grillen ist nicht lizenziert!",
		},
		{
			speaker: "SMOKEY JOE",
			text: "Was kostet die Lizenz?",
		},
		{
			speaker: "ZUNFT-HERALD",
			text: "Euer Leben.",
		},
		{
			speaker: "SMOKEY JOE",
			text: "...zu teuer.",
		},
		{
			speaker: "",
			text: "Er zieht die Räucherpistole.",
		},
	],
};

export const CUTSCENE_LEVEL3_INTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.GAME,
	nextSceneData: { levelId: "level3" },
	launchScenes: [SCENE_KEYS.UI],
	lines: [
		{
			speaker: "",
			text: "MEGA-SMOKER 3000 — INITIALISIERUNG ABGESCHLOSSEN\nZIEL: GRILLFORCE\nPROGNOSE: 100% ERFOLGSWAHRSCHEINLICHKEIT",
		},
		{
			speaker: "BBQ-BARONIN",
			text: "Hundert Prozent.",
		},
		{
			speaker: "",
			text: "Sie lädt die Rotisserie-Lanze.",
		},
		{
			speaker: "BBQ-BARONIN",
			text: "Wie erfrischend optimistisch.",
		},
	],
};

export const CUTSCENE_LEVEL1_OUTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.CUTSCENE,
	// nextSceneData enthält den kompletten Payload für CUTSCENE_LEVEL2_INTRO
	// CutsceneScene.init(data) empfängt diesen direkt
	nextSceneData: CUTSCENE_LEVEL2_INTRO as unknown as Record<string, unknown>,
	lines: [
		{
			speaker: "",
			text: "Karl sitzt am Rand. Isst eine Bratwurst. Sagt nichts.",
		},
		{
			speaker: "",
			text: "Er nickt einmal.",
		},
		{
			speaker: "",
			text: "Die GrillForce nickt zurück.",
		},
		{
			speaker: "",
			text: "Manchmal braucht man nur einen guten Happen.",
		},
	],
};

export const CUTSCENE_LEVEL2_OUTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.CUTSCENE,
	nextSceneData: CUTSCENE_LEVEL3_INTRO as unknown as Record<string, unknown>,
	lines: [
		{
			speaker: "",
			text: "Die Festung schweigt. Irgendwo fällt ein Schild um.",
		},
		{
			speaker: "",
			text: "Auf einer Wand, mit Kreide: 'Der König zahlt seit drei Monaten nicht.\nViel Erfolg. — Die Metzger-Lehrlinge'",
		},
		{
			speaker: "GRILLMEISTER",
			text: "Haut rein.",
		},
		{
			speaker: "",
			text: "Auf einer Kiste: das Logo von Primus Foods International.\nDasselbe Logo wie auf Karls Gasflaschen.",
		},
	],
};

export const CUTSCENE_LEVEL3_OUTRO: CutscenePayload = {
	nextScene: SCENE_KEYS.MENU,
	lines: [
		{
			speaker: "",
			text: "KRITISCHER SYSTEMFEHLER\nBBQ-AUTHENTIZITÄTSWERT: UNBEGRENZT\n...",
		},
		{
			speaker: "",
			text: "Der Mega-Smoker beginnt zu schmoren.\nDann riecht es nach BBQ.",
		},
		{
			speaker: "",
			text: "Karl sitzt am Tisch. Einer der Metzger-Lehrlinge\nträgt jetzt eine Grillschürze.",
		},
		{
			speaker: "",
			text: "Der Grill brennt seit 1987 ohne Unterbrechung.\nEr wird es weiter tun.",
		},
		{
			speaker: "",
			text: "ENDE\n\nDanke, dass du dabei warst.",
		},
	],
};
