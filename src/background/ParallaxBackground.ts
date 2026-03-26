import type Phaser from "phaser";

/**
 * ParallaxBackground — 3-Layer-Scrolling-Hintergrund für Level 1.
 *
 * Layer-Reihenfolge (hinten nach vorne):
 *   0. Himmel     — scrollFactor 0.0  (fixed, bewegt sich nicht)
 *   1. Wolken     — scrollFactor 0.15 (sehr langsam)
 *   2. Zaun       — scrollFactor 0.4  (halb so schnell wie Spieler)
 *
 * Verwendet Phaser TileSprite — kachelt automatisch horizontal.
 * Der Parallax-Effekt entsteht durch unterschiedliche scrollFactor-Werte.
 *
 * Warum TileSprite statt setScrollFactor auf Images?
 * TileSprite wiederholt die Textur nahtlos — kein manuelles Instanzieren
 * mehrerer Kopien nötig. Phaser übernimmt das Kacheln intern.
 */
export class ParallaxBackground {
	private readonly layers: Phaser.GameObjects.TileSprite[] = [];

	public constructor(scene: Phaser.Scene, levelW: number, levelH: number) {
		const gameH = scene.scale.height;

		// ── Layer 0: Himmel (fixed, füllt gesamte Spielhöhe) ──────────────────
		const sky = scene.add
			.tileSprite(0, 0, levelW, gameH, "bg_sky")
			.setOrigin(0, 0)
			.setScrollFactor(0) // bewegt sich gar nicht
			.setDepth(-30);
		this.layers.push(sky);

		// ── Layer 1: Wolken (sehr langsam) ────────────────────────────────────
		const clouds = scene.add
			.tileSprite(0, 20, levelW, 80, "bg_clouds")
			.setOrigin(0, 0)
			.setScrollFactor(0.15)
			.setDepth(-20);
		this.layers.push(clouds);

		// ── Layer 2: Zaun + Büsche (halb-speed) ───────────────────────────────
		const fence = scene.add
			.tileSprite(0, levelH - 64, levelW, 64, "bg_fence")
			.setOrigin(0, 0)
			.setScrollFactor(0.4)
			.setDepth(-10);
		this.layers.push(fence);

		void levelH;
	}

	/**
	 * Muss jeden Frame aufgerufen werden um das Wolken-Kacheln
	 * an die Kamera-Position anzupassen.
	 *
	 * Phaser's scrollFactor erledigt den Parallax-Offset automatisch —
	 * wir müssen nur das tilePositionX für Wolken leicht verschieben
	 * damit sie sich sanft "bewegen" (atmosphärischer Drift).
	 */
	public update(cameraScrollX: number): void {
		// Wolken: leichter horizontaler Drift unabhängig von Kamera
		const clouds = this.layers[1];
		if (clouds !== undefined) {
			clouds.tilePositionX = cameraScrollX * 0.15;
		}

		// Zaun: scrollt mit Kamera (Phaser scrollFactor=0.4 reicht,
		// aber tilePosition sync hält das Kacheln korrekt)
		const fence = this.layers[2];
		if (fence !== undefined) {
			fence.tilePositionX = cameraScrollX * 0.4;
		}
	}

	public destroy(): void {
		for (const layer of this.layers) {
			layer.destroy();
		}
	}
}
