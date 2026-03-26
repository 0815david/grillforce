import type Phaser from "phaser";

/**
 * Generiert Placeholder-Spritesheets programmatisch via Phaser Graphics.
 * Wird in PreloadScene aufgerufen — ersetzt echte Assets bis M3.
 *
 * Alle Sprites sind 16x16px (TILE_SIZE).
 */

const FRAME_W = 16;
const FRAME_H = 16;

/**
 * Zeichnet ein einzelnes Frame auf einen OffscreenCanvas
 * und gibt die DataURL zurück.
 */
function createSpritesheet(
	frames: Array<(ctx: CanvasRenderingContext2D) => void>,
): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = FRAME_W * frames.length;
	canvas.height = FRAME_H;
	const ctx = canvas.getContext("2d");
	if (ctx === null) {
		throw new Error("Canvas 2D context nicht verfügbar");
	}

	frames.forEach((drawFn, i) => {
		ctx.save();
		ctx.translate(i * FRAME_W, 0);
		drawFn(ctx);
		ctx.restore();
	});

	return canvas;
}

/**
 * Registriert eine Canvas-Textur in Phaser.
 */
function registerTexture(
	scene: Phaser.Scene,
	key: string,
	canvas: HTMLCanvasElement,
	frameWidth: number,
	frameHeight: number,
): void {
	if (scene.textures.exists(key)) {
		return;
	}
	scene.textures.addCanvas(key, canvas);
	// Frame-Daten manuell hinzufügen für Animationen
	const texture = scene.textures.get(key);
	const frameCount = Math.floor(canvas.width / frameWidth);
	for (let i = 0; i < frameCount; i++) {
		texture.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
	}
}

// ─── Spieler-Placeholder ──────────────────────────────────────────────────────

function drawPlayerBody(ctx: CanvasRenderingContext2D, legOffset = 0): void {
	// Körper (orange)
	ctx.fillStyle = "#ff6600";
	ctx.fillRect(4, 2, 8, 8);
	// Kopf (heller)
	ctx.fillStyle = "#ffaa44";
	ctx.fillRect(5, 0, 6, 4);
	// Augen
	ctx.fillStyle = "#000000";
	ctx.fillRect(6, 1, 1, 1);
	ctx.fillRect(9, 1, 1, 1);
	// Beine
	ctx.fillStyle = "#884400";
	ctx.fillRect(5, 10 + legOffset, 2, 4);
	ctx.fillRect(9, 10 - legOffset, 2, 4);
	// Zange (Waffe-Placeholder)
	ctx.fillStyle = "#aaaaaa";
	ctx.fillRect(12, 4, 2, 5);
	ctx.fillRect(13, 3, 1, 2);
}

export function createPlayerTextures(scene: Phaser.Scene): void {
	// Idle (2 Frames — leichtes Atmen)
	const idleCanvas = createSpritesheet([
		(ctx) => drawPlayerBody(ctx, 0),
		(ctx) => {
			// leicht gestaucht
			ctx.fillStyle = "#ff6600";
			ctx.fillRect(4, 3, 8, 7);
			ctx.fillStyle = "#ffaa44";
			ctx.fillRect(5, 1, 6, 4);
			ctx.fillStyle = "#000000";
			ctx.fillRect(6, 2, 1, 1);
			ctx.fillRect(9, 2, 1, 1);
			ctx.fillStyle = "#884400";
			ctx.fillRect(5, 10, 2, 4);
			ctx.fillRect(9, 10, 2, 4);
			ctx.fillStyle = "#aaaaaa";
			ctx.fillRect(12, 5, 2, 4);
			ctx.fillRect(13, 4, 1, 2);
		},
	]);
	registerTexture(scene, "player_idle", idleCanvas, FRAME_W, FRAME_H);

	// Run (4 Frames — Beinbewegung)
	const runOffsets = [2, 1, -2, -1];
	const runCanvas = createSpritesheet(
		runOffsets.map((offset) => (ctx: CanvasRenderingContext2D) => drawPlayerBody(ctx, offset)),
	);
	registerTexture(scene, "player_run", runCanvas, FRAME_W, FRAME_H);

	// Jump (1 Frame — Beine zusammen, leicht gestreckt)
	const jumpCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#ff6600";
			ctx.fillRect(4, 1, 8, 9);
			ctx.fillStyle = "#ffaa44";
			ctx.fillRect(5, 0, 6, 4);
			ctx.fillStyle = "#000000";
			ctx.fillRect(6, 1, 1, 1);
			ctx.fillRect(9, 1, 1, 1);
			// Beine zusammen, angezogen
			ctx.fillStyle = "#884400";
			ctx.fillRect(5, 10, 5, 3);
			ctx.fillStyle = "#aaaaaa";
			ctx.fillRect(12, 3, 2, 5);
			ctx.fillRect(13, 2, 1, 2);
		},
	]);
	registerTexture(scene, "player_jump", jumpCanvas, FRAME_W, FRAME_H);

	// Duck (1 Frame — geduckt)
	const duckCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#ff6600";
			ctx.fillRect(3, 6, 9, 5);
			ctx.fillStyle = "#ffaa44";
			ctx.fillRect(4, 5, 7, 4);
			ctx.fillStyle = "#000000";
			ctx.fillRect(6, 6, 1, 1);
			ctx.fillRect(9, 6, 1, 1);
			ctx.fillStyle = "#884400";
			ctx.fillRect(4, 11, 7, 3);
			ctx.fillStyle = "#aaaaaa";
			ctx.fillRect(12, 7, 2, 3);
		},
	]);
	registerTexture(scene, "player_duck", duckCanvas, FRAME_W, FRAME_H);
}

// ─── Tileset-Placeholder ──────────────────────────────────────────────────────

export function createTileTextures(scene: Phaser.Scene): void {
	// Boden-Tile (Gras oben, Erde unten)
	const groundCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#553300";
			ctx.fillRect(0, 0, 16, 16);
			ctx.fillStyle = "#228833";
			ctx.fillRect(0, 0, 16, 4);
			// Grasdeko
			ctx.fillStyle = "#33aa44";
			ctx.fillRect(2, 0, 1, 3);
			ctx.fillRect(5, 0, 2, 2);
			ctx.fillRect(10, 0, 1, 3);
			ctx.fillRect(13, 0, 2, 2);
		},
	]);
	registerTexture(scene, "tile_ground", groundCanvas, FRAME_W, FRAME_H);

	// Plattform-Tile (Holz)
	const platformCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#885500";
			ctx.fillRect(0, 0, 16, 16);
			ctx.fillStyle = "#aa7722";
			ctx.fillRect(0, 2, 16, 2);
			ctx.fillRect(0, 8, 16, 2);
			ctx.fillRect(0, 14, 16, 2);
			// Holzmaserung
			ctx.fillStyle = "#774400";
			ctx.fillRect(3, 0, 1, 16);
			ctx.fillRect(9, 0, 1, 16);
		},
	]);
	registerTexture(scene, "tile_platform", platformCanvas, FRAME_W, FRAME_H);

	// Hintergrund-Tile (Himmel)
	const skyCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#5588cc";
			ctx.fillRect(0, 0, 16, 16);
		},
	]);
	registerTexture(scene, "tile_sky", skyCanvas, FRAME_W, FRAME_H);
}

// ─── Gegner-Placeholder ───────────────────────────────────────────────────────

export function createEnemyTextures(scene: Phaser.Scene): void {
	// Würstchen-Zombie (rot-braun, bedrohlich)
	const wuerstchenCanvas = createSpritesheet([
		(ctx) => {
			// Körper (dunkelrot)
			ctx.fillStyle = "#aa2200";
			ctx.fillRect(3, 2, 10, 10);
			// Kopf (heller, fleischig)
			ctx.fillStyle = "#cc4422";
			ctx.fillRect(4, 0, 8, 5);
			// Augen (gelb — böse)
			ctx.fillStyle = "#ffff00";
			ctx.fillRect(5, 1, 2, 2);
			ctx.fillRect(9, 1, 2, 2);
			// Beine
			ctx.fillStyle = "#881100";
			ctx.fillRect(4, 12, 3, 4);
			ctx.fillRect(9, 12, 3, 4);
		},
		(ctx) => {
			// Walk-Frame 2
			ctx.fillStyle = "#aa2200";
			ctx.fillRect(3, 2, 10, 10);
			ctx.fillStyle = "#cc4422";
			ctx.fillRect(4, 0, 8, 5);
			ctx.fillStyle = "#ffff00";
			ctx.fillRect(5, 1, 2, 2);
			ctx.fillRect(9, 1, 2, 2);
			ctx.fillStyle = "#881100";
			ctx.fillRect(4, 12, 3, 3);
			ctx.fillRect(9, 13, 3, 3);
		},
	]);
	registerTexture(scene, "enemy_wuerstchen", wuerstchenCanvas, FRAME_W, FRAME_H);

	// Steak-Golem (grau-braun, massig)
	const steakGolemCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#664433";
			ctx.fillRect(2, 1, 12, 12);
			ctx.fillStyle = "#885544";
			ctx.fillRect(3, 0, 10, 6);
			ctx.fillStyle = "#ff4400";
			ctx.fillRect(5, 2, 2, 2);
			ctx.fillRect(9, 2, 2, 2);
			ctx.fillStyle = "#553322";
			ctx.fillRect(3, 13, 4, 3);
			ctx.fillRect(9, 13, 4, 3);
		},
	]);
	registerTexture(scene, "enemy_steak_golem", steakGolemCanvas, FRAME_W, FRAME_H);

	// Chicken-Bomber (gelb, klein, schnell)
	const chickenBomberCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#ddcc00";
			ctx.fillRect(4, 3, 8, 9);
			ctx.fillStyle = "#ffee44";
			ctx.fillRect(5, 1, 6, 5);
			ctx.fillStyle = "#ff0000";
			ctx.fillRect(6, 2, 1, 1);
			ctx.fillRect(9, 2, 1, 1);
			// Bombe
			ctx.fillStyle = "#222222";
			ctx.fillRect(6, 12, 4, 4);
			ctx.fillStyle = "#ff4400";
			ctx.fillRect(7, 11, 2, 1);
		},
	]);
	registerTexture(scene, "enemy_chicken_bomber", chickenBomberCanvas, FRAME_W, FRAME_H);

	// Grill-Rival (orange wie Grillmeister, aber dunkler)
	const grillRivalCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#994400";
			ctx.fillRect(4, 2, 8, 8);
			ctx.fillStyle = "#bb6622";
			ctx.fillRect(5, 0, 6, 4);
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(6, 1, 1, 1);
			ctx.fillRect(9, 1, 1, 1);
			ctx.fillStyle = "#663300";
			ctx.fillRect(5, 10, 2, 4);
			ctx.fillRect(9, 10, 2, 4);
			// Waffe (Spachtel)
			ctx.fillStyle = "#888888";
			ctx.fillRect(0, 4, 4, 2);
			ctx.fillRect(0, 3, 3, 1);
		},
	]);
	registerTexture(scene, "enemy_grill_rival", grillRivalCanvas, FRAME_W, FRAME_H);

	// Kebab-Drohne (lila-grau, fliegend)
	const kebabDroneCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#554477";
			ctx.fillRect(3, 4, 10, 8);
			ctx.fillStyle = "#7766aa";
			ctx.fillRect(4, 2, 8, 6);
			ctx.fillStyle = "#ff6600";
			ctx.fillRect(6, 3, 1, 1);
			ctx.fillRect(9, 3, 1, 1);
			// Rotoren
			ctx.fillStyle = "#aaaaaa";
			ctx.fillRect(0, 3, 3, 1);
			ctx.fillRect(13, 3, 3, 1);
		},
	]);
	registerTexture(scene, "enemy_kebab_drone", kebabDroneCanvas, FRAME_W, FRAME_H);
}

// ─── Parallax-Placeholder ─────────────────────────────────────────────────────

/**
 * Erzeugt Texturen für die 3 Parallax-Layer (Himmel, Wolken, Zaun).
 * Farben basieren auf der Art-Direction-Palette aus GAME-DESIGN.md.
 *
 * Layer 0 — Himmel:       breites Einfarbig-Tile, scrollt am langsamsten (0.05)
 * Layer 1 — Wolken:       lockere Wolkenformen, scrollt langsam (0.15)
 * Layer 2 — Zaun/Büsche:  Vorstadt-Zaun + Buschsilhouetten, scrollt schneller (0.4)
 */
export function createParallaxTextures(scene: Phaser.Scene): void {
	if (scene.textures.exists("bg_sky")) {
		return;
	}

	// Layer 0: Himmel (Gradient-Simulation via 2 Bänder)
	const skyCanvas = document.createElement("canvas");
	skyCanvas.width = 4;
	skyCanvas.height = 480;
	const skyCtx = skyCanvas.getContext("2d");
	if (skyCtx !== null) {
		// Obere Hälfte heller Blau, untere etwas wärmer
		skyCtx.fillStyle = "#6ba3d6";
		skyCtx.fillRect(0, 0, 4, 280);
		skyCtx.fillStyle = "#8bbce0";
		skyCtx.fillRect(0, 280, 4, 200);
	}
	scene.textures.addCanvas("bg_sky", skyCanvas);

	// Layer 1: Wolken (breites Tile mit lockeren Wolkenklecksen)
	const cloudCanvas = document.createElement("canvas");
	cloudCanvas.width = 256;
	cloudCanvas.height = 80;
	const cloudCtx = cloudCanvas.getContext("2d");
	if (cloudCtx !== null) {
		// transparent
		cloudCtx.clearRect(0, 0, 256, 80);
		// Wolke 1
		cloudCtx.fillStyle = "rgba(255,255,255,0.85)";
		cloudCtx.fillRect(10, 10, 60, 18);
		cloudCtx.fillRect(20, 4, 40, 12);
		cloudCtx.fillRect(15, 22, 50, 8);
		// Wolke 2
		cloudCtx.fillRect(110, 30, 80, 20);
		cloudCtx.fillRect(120, 22, 55, 14);
		cloudCtx.fillRect(115, 42, 65, 8);
		// Wolke 3 (kleiner)
		cloudCtx.fillStyle = "rgba(255,255,255,0.6)";
		cloudCtx.fillRect(210, 8, 38, 14);
		cloudCtx.fillRect(216, 4, 25, 10);
	}
	scene.textures.addCanvas("bg_clouds", cloudCanvas);

	// Layer 2: Zaun + Buschsilhouetten (breites Tile, kachelt horizontal)
	const fenceCanvas = document.createElement("canvas");
	fenceCanvas.width = 128;
	fenceCanvas.height = 64;
	const fenceCtx = fenceCanvas.getContext("2d");
	if (fenceCtx !== null) {
		fenceCtx.clearRect(0, 0, 128, 64);

		// Busch-Silhouetten (dunkelgrün)
		fenceCtx.fillStyle = "#2d5a27";
		fenceCtx.fillRect(0, 30, 30, 34);
		fenceCtx.fillRect(5, 22, 20, 14);
		fenceCtx.fillRect(60, 26, 40, 38);
		fenceCtx.fillRect(65, 18, 28, 14);
		fenceCtx.fillStyle = "#3a7a32";
		fenceCtx.fillRect(10, 28, 15, 12);
		fenceCtx.fillRect(70, 24, 20, 10);

		// Holz-Zaun (BBQ-Braun aus Palette: #8B4513)
		fenceCtx.fillStyle = "#8B4513";
		// Querbalken oben
		fenceCtx.fillRect(0, 36, 128, 4);
		// Querbalken mitte
		fenceCtx.fillRect(0, 48, 128, 3);
		// Pfosten alle 16px
		for (let x = 0; x < 128; x += 16) {
			fenceCtx.fillStyle = "#7a3b10";
			fenceCtx.fillRect(x, 32, 5, 32);
			// Pfostenkopf (spitz)
			fenceCtx.fillStyle = "#9b5523";
			fenceCtx.fillRect(x + 1, 30, 3, 4);
		}
	}
	scene.textures.addCanvas("bg_fence", fenceCanvas);
}

export function createProjectileTextures(scene: Phaser.Scene): void {
	// Grillmeister-Projektil (Feuerzunge)
	const grillmeisterProjCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#ff6600";
			ctx.fillRect(0, 6, 16, 4);
			ctx.fillStyle = "#ffff00";
			ctx.fillRect(2, 7, 8, 2);
		},
	]);
	registerTexture(scene, "projectile_grillmeister", grillmeisterProjCanvas, FRAME_W, FRAME_H);

	// Generisches Gegner-Projektil (kleine rote Kugel)
	const enemyProjCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#cc0000";
			ctx.fillRect(6, 6, 4, 4);
			ctx.fillStyle = "#ff4444";
			ctx.fillRect(7, 7, 2, 2);
		},
	]);
	registerTexture(scene, "projectile_enemy", enemyProjCanvas, FRAME_W, FRAME_H);

	// Smokey-Projektil
	const smokeyProjCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#556677";
			ctx.fillRect(4, 4, 8, 8);
			ctx.fillStyle = "#8899aa";
			ctx.fillRect(6, 6, 4, 4);
		},
	]);
	registerTexture(scene, "projectile_smokey", smokeyProjCanvas, FRAME_W, FRAME_H);

	// Vegan-Projektil (grün)
	const veganProjCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#228833";
			ctx.fillRect(5, 5, 6, 6);
			ctx.fillStyle = "#44cc44";
			ctx.fillRect(6, 6, 4, 4);
		},
	]);
	registerTexture(scene, "projectile_vegan", veganProjCanvas, FRAME_W, FRAME_H);

	// Baronin-Projektil (pink/gold)
	const baroninProjCanvas = createSpritesheet([
		(ctx) => {
			ctx.fillStyle = "#cc44aa";
			ctx.fillRect(0, 6, 16, 4);
			ctx.fillStyle = "#ffcc00";
			ctx.fillRect(4, 7, 8, 2);
		},
	]);
	registerTexture(scene, "projectile_baronin", baroninProjCanvas, FRAME_W, FRAME_H);
}
