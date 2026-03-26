import { SCENE_KEYS } from "@/config/constants";
import Phaser from "phaser";

/**
 * BootScene — erster Start.
 * Initialisiert Capacitor, setzt globale Einstellungen, startet PreloadScene.
 * Kein Asset-Laden hier — nur Bootstrap-Logik.
 */
export class BootScene extends Phaser.Scene {
	constructor() {
		super({ key: SCENE_KEYS.BOOT });
	}

	public create(): void {
		// Landscape-Modus erzwingen (wird in M6 mit Capacitor-Screen-API erweitert)
		this.scale.orientation = Phaser.Scale.Orientation.LANDSCAPE;

		this.scene.start(SCENE_KEYS.PRELOAD);
	}
}
