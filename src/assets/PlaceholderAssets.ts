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
