import type Phaser from "phaser";

/**
 * Generiert Placeholder-Spritesheets programmatisch via Canvas 2D.
 *
 * Upgrade M3: 48×48px Frames (vorher 16×16) mit antialias-freundlichem
 * rounded-rect Stil. Jeder Held hat eine eigene Farbe.
 * Alle Sprites werden ohne setScale verwendet — 48px = natürliche Größe.
 */

const FRAME_W = 48;
const FRAME_H = 48;

/** Zeichnet einen abgerundeten Rechteck-Helfer */
function roundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number,
): void {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}

function createSpritesheet(
	frameCount: number,
	drawFn: (ctx: CanvasRenderingContext2D, frame: number) => void,
): HTMLCanvasElement {
	const canvas = document.createElement("canvas");
	canvas.width = FRAME_W * frameCount;
	canvas.height = FRAME_H;
	const ctx = canvas.getContext("2d");
	if (ctx === null) {
		throw new Error("Canvas 2D context nicht verfügbar");
	}
	for (let i = 0; i < frameCount; i++) {
		ctx.save();
		ctx.translate(i * FRAME_W, 0);
		drawFn(ctx, i);
		ctx.restore();
	}
	return canvas;
}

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
	const texture = scene.textures.get(key);
	const frameCount = Math.floor(canvas.width / frameWidth);
	for (let i = 0; i < frameCount; i++) {
		texture.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
	}
}

// ─── Held-Farbpaletten ───────────────────────────────────────────────────────

interface HeroColors {
	body: string;
	bodyDark: string;
	head: string;
	legs: string;
	weapon: string;
	eye: string;
	highlight: string;
}

/** Direkt-Zugriff ohne undefined-Overhead dank const-Objekten */
const GRILLMEISTER_COLORS: HeroColors = {
	body: "#e85d04",
	bodyDark: "#9c2c00",
	head: "#ffba08",
	legs: "#7b2d00",
	weapon: "#b0bec5",
	eye: "#1a1a1a",
	highlight: "#ffd166",
};
const SMOKEY_JOE_COLORS: HeroColors = {
	body: "#546e7a",
	bodyDark: "#263238",
	head: "#90a4ae",
	legs: "#37474f",
	weapon: "#78909c",
	eye: "#e0f7fa",
	highlight: "#b0bec5",
};
const VEGANE_BEDROHUNG_COLORS: HeroColors = {
	body: "#2e7d32",
	bodyDark: "#1b5e20",
	head: "#a5d6a7",
	legs: "#1a4a1a",
	weapon: "#66bb6a",
	eye: "#ffffff",
	highlight: "#c8e6c9",
};
const BBQ_BARONIN_COLORS: HeroColors = {
	body: "#880e4f",
	bodyDark: "#4a0030",
	head: "#f48fb1",
	legs: "#560027",
	weapon: "#ffd700",
	eye: "#fff9c4",
	highlight: "#ff80ab",
};

// ─── Spieler-Placeholder ──────────────────────────────────────────────────────

function drawHeroBody(
	ctx: CanvasRenderingContext2D,
	colors: HeroColors,
	legOffset = 0,
	weaponAngle = 0,
): void {
	const { body, bodyDark, head, legs, weapon, eye, highlight } = colors;

	// Schatten unter Figur
	ctx.fillStyle = "rgba(0,0,0,0.18)";
	ctx.beginPath();
	ctx.ellipse(24, 45, 14, 4, 0, 0, Math.PI * 2);
	ctx.fill();

	// Beine
	ctx.fillStyle = legs;
	roundRect(ctx, 12, 30 + legOffset, 8, 14, 3);
	ctx.fill();
	roundRect(ctx, 22, 30 - legOffset, 8, 14, 3);
	ctx.fill();

	// Körper
	ctx.fillStyle = body;
	roundRect(ctx, 10, 14, 26, 20, 5);
	ctx.fill();

	// Körper-Highlight (obere Ecke)
	const grad = ctx.createLinearGradient(10, 14, 10, 30);
	grad.addColorStop(0, "rgba(255,255,255,0.22)");
	grad.addColorStop(1, "rgba(0,0,0,0)");
	ctx.fillStyle = grad;
	roundRect(ctx, 10, 14, 26, 20, 5);
	ctx.fill();

	// Körper-Rand
	ctx.strokeStyle = bodyDark;
	ctx.lineWidth = 1.5;
	roundRect(ctx, 10, 14, 26, 20, 5);
	ctx.stroke();

	// Kopf
	ctx.fillStyle = head;
	roundRect(ctx, 13, 3, 22, 16, 5);
	ctx.fill();
	ctx.strokeStyle = bodyDark;
	ctx.lineWidth = 1.5;
	roundRect(ctx, 13, 3, 22, 16, 5);
	ctx.stroke();

	// Highlight Kopf
	ctx.fillStyle = highlight;
	roundRect(ctx, 15, 5, 10, 5, 3);
	ctx.fill();
	ctx.globalAlpha = 0.35;
	ctx.fill();
	ctx.globalAlpha = 1;

	// Augen
	ctx.fillStyle = eye;
	ctx.beginPath();
	ctx.ellipse(19, 11, 2.5, 2.5, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(29, 11, 2.5, 2.5, 0, 0, Math.PI * 2);
	ctx.fill();
	// Pupillen
	ctx.fillStyle = "#222";
	ctx.beginPath();
	ctx.ellipse(20, 11, 1.2, 1.2, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(30, 11, 1.2, 1.2, 0, 0, Math.PI * 2);
	ctx.fill();

	// Waffe (Zange/Pistole) — rotiert je nach weaponAngle
	ctx.save();
	ctx.translate(38, 22);
	ctx.rotate(weaponAngle);
	ctx.fillStyle = weapon;
	ctx.strokeStyle = bodyDark;
	ctx.lineWidth = 1;
	roundRect(ctx, 0, -3, 10, 6, 2);
	ctx.fill();
	ctx.stroke();
	// Zangen-Spitze
	ctx.fillStyle = "#90a4ae";
	ctx.beginPath();
	ctx.moveTo(10, -4);
	ctx.lineTo(14, -1);
	ctx.lineTo(10, -1);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(10, 4);
	ctx.lineTo(14, 1);
	ctx.lineTo(10, 1);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

export function createPlayerTextures(scene: Phaser.Scene): void {
	const colorSets: Array<{ heroKey: string; suffix: string; colors: HeroColors }> = [
		{ heroKey: "grillmeister", suffix: "", colors: GRILLMEISTER_COLORS },
		{ heroKey: "smokey_joe", suffix: "_smokey_joe", colors: SMOKEY_JOE_COLORS },
		{ heroKey: "vegane_bedrohung", suffix: "_vegane_bedrohung", colors: VEGANE_BEDROHUNG_COLORS },
		{ heroKey: "bbq_baronin", suffix: "_bbq_baronin", colors: BBQ_BARONIN_COLORS },
	];

	for (const { suffix, colors } of colorSets) {
		// Idle (2 Frames — leichtes Atmen)
		const idleCanvas = createSpritesheet(2, (ctx, frame) => {
			drawHeroBody(ctx, colors, frame === 0 ? 0 : 1, 0);
		});
		registerTexture(scene, `player_idle${suffix}`, idleCanvas, FRAME_W, FRAME_H);

		// Run (4 Frames — Beinbewegung)
		const runOffsets = [4, 2, -4, -2];
		const runCanvas = createSpritesheet(4, (ctx, frame) => {
			drawHeroBody(ctx, colors, runOffsets[frame] ?? 0, 0);
		});
		registerTexture(scene, `player_run${suffix}`, runCanvas, FRAME_W, FRAME_H);

		// Jump (1 Frame — Beine angezogen)
		const jumpCanvas = createSpritesheet(1, (ctx) => {
			drawHeroBody(ctx, colors, -4, -0.3);
		});
		registerTexture(scene, `player_jump${suffix}`, jumpCanvas, FRAME_W, FRAME_H);

		// Duck (1 Frame — geduckt, breiter)
		const duckCanvas = createSpritesheet(1, (ctx) => {
			const c = colors;
			// Schatten
			ctx.fillStyle = "rgba(0,0,0,0.18)";
			ctx.beginPath();
			ctx.ellipse(24, 45, 16, 4, 0, 0, Math.PI * 2);
			ctx.fill();
			// Beine (kürzer, breiter auseinander)
			ctx.fillStyle = c.legs;
			roundRect(ctx, 8, 36, 10, 9, 3);
			ctx.fill();
			roundRect(ctx, 24, 36, 10, 9, 3);
			ctx.fill();
			// Körper (geduckter, flacher)
			ctx.fillStyle = c.body;
			roundRect(ctx, 8, 22, 30, 16, 5);
			ctx.fill();
			ctx.strokeStyle = c.bodyDark;
			ctx.lineWidth = 1.5;
			roundRect(ctx, 8, 22, 30, 16, 5);
			ctx.stroke();
			// Kopf
			ctx.fillStyle = c.head;
			roundRect(ctx, 11, 10, 22, 14, 5);
			ctx.fill();
			ctx.strokeStyle = c.bodyDark;
			ctx.lineWidth = 1.5;
			roundRect(ctx, 11, 10, 22, 14, 5);
			ctx.stroke();
			// Augen
			ctx.fillStyle = c.eye;
			ctx.beginPath();
			ctx.ellipse(18, 16, 2.5, 2.5, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.beginPath();
			ctx.ellipse(28, 16, 2.5, 2.5, 0, 0, Math.PI * 2);
			ctx.fill();
		});
		registerTexture(scene, `player_duck${suffix}`, duckCanvas, FRAME_W, FRAME_H);
	}

	// Rückwärts-Kompatibilität: "player_idle" ohne Suffix bleibt Grillmeister
}

// ─── Tileset-Placeholder ──────────────────────────────────────────────────────

export function createTileTextures(scene: Phaser.Scene): void {
	if (scene.textures.exists("tile_ground")) {
		return;
	}

	const groundCanvas = createSpritesheet(1, (ctx) => {
		// Erde
		ctx.fillStyle = "#6d4c41";
		roundRect(ctx, 0, 0, 48, 48, 0);
		ctx.fill();
		// Gras
		const grassGrad = ctx.createLinearGradient(0, 0, 0, 16);
		grassGrad.addColorStop(0, "#56ab2f");
		grassGrad.addColorStop(1, "#4a8f25");
		ctx.fillStyle = grassGrad;
		roundRect(ctx, 0, 0, 48, 14, 2);
		ctx.fill();
		// Grasbüschel
		ctx.fillStyle = "#76c442";
		for (const gx of [6, 16, 28, 40]) {
			ctx.fillRect(gx, 0, 3, 6);
			ctx.fillRect(gx + 1, 0, 1, 8);
		}
	});
	registerTexture(scene, "tile_ground", groundCanvas, FRAME_W, FRAME_H);

	const platformCanvas = createSpritesheet(1, (ctx) => {
		// Holz-Basis
		ctx.fillStyle = "#a0522d";
		roundRect(ctx, 0, 0, 48, 48, 3);
		ctx.fill();
		// Holzmaserung
		ctx.strokeStyle = "#7b3f1e";
		ctx.lineWidth = 2;
		for (let lineY = 8; lineY < 48; lineY += 14) {
			ctx.beginPath();
			ctx.moveTo(0, lineY);
			ctx.lineTo(48, lineY);
			ctx.stroke();
		}
		// Kante oben (heller)
		ctx.fillStyle = "#c68642";
		ctx.fillRect(0, 0, 48, 5);
	});
	registerTexture(scene, "tile_platform", platformCanvas, FRAME_W, FRAME_H);

	const skyCanvas = createSpritesheet(1, (ctx) => {
		ctx.fillStyle = "#64b5f6";
		ctx.fillRect(0, 0, 48, 48);
	});
	registerTexture(scene, "tile_sky", skyCanvas, FRAME_W, FRAME_H);
}

// ─── Gegner-Placeholder ───────────────────────────────────────────────────────

export function createEnemyTextures(scene: Phaser.Scene): void {
	// Würstchen-Zombie (2 Walk-Frames)
	const wuerstchenCanvas = createSpritesheet(2, (ctx, frame) => {
		const legOff = frame === 0 ? 3 : -3;
		// Schatten
		ctx.fillStyle = "rgba(0,0,0,0.15)";
		ctx.beginPath();
		ctx.ellipse(24, 45, 12, 3, 0, 0, Math.PI * 2);
		ctx.fill();
		// Beine
		ctx.fillStyle = "#7c1f0a";
		roundRect(ctx, 11, 30 + legOff, 8, 14, 3);
		ctx.fill();
		roundRect(ctx, 22, 30 - legOff, 8, 14, 3);
		ctx.fill();
		// Körper (bauchig — Würstchen-Form)
		ctx.fillStyle = "#c0392b";
		roundRect(ctx, 8, 14, 30, 22, 8);
		ctx.fill();
		ctx.strokeStyle = "#7c1f0a";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 8, 14, 30, 22, 8);
		ctx.stroke();
		// Kopf (dunkler, fleischig)
		ctx.fillStyle = "#e84e3a";
		roundRect(ctx, 11, 3, 24, 16, 6);
		ctx.fill();
		ctx.strokeStyle = "#7c1f0a";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 11, 3, 24, 16, 6);
		ctx.stroke();
		// Böse gelbe Augen
		ctx.fillStyle = "#f1c40f";
		ctx.beginPath();
		ctx.ellipse(18, 10, 3, 3.5, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(30, 10, 3, 3.5, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#1a1a1a";
		ctx.beginPath();
		ctx.ellipse(18, 10, 1.5, 1.5, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(30, 10, 1.5, 1.5, 0, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "enemy_wuerstchen", wuerstchenCanvas, FRAME_W, FRAME_H);

	// Steak-Golem (massig, breiter)
	const golemCanvas = createSpritesheet(1, (ctx) => {
		// Schatten
		ctx.fillStyle = "rgba(0,0,0,0.2)";
		ctx.beginPath();
		ctx.ellipse(24, 45, 18, 5, 0, 0, Math.PI * 2);
		ctx.fill();
		// Breite Beine
		ctx.fillStyle = "#4e342e";
		roundRect(ctx, 6, 32, 12, 14, 3);
		ctx.fill();
		roundRect(ctx, 26, 32, 12, 14, 3);
		ctx.fill();
		// Massiger Körper
		ctx.fillStyle = "#795548";
		roundRect(ctx, 4, 12, 38, 24, 6);
		ctx.fill();
		ctx.strokeStyle = "#3e2723";
		ctx.lineWidth = 2;
		roundRect(ctx, 4, 12, 38, 24, 6);
		ctx.stroke();
		// Marmorierung (Fleisch-Muster)
		ctx.strokeStyle = "rgba(255,200,150,0.3)";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(10, 20);
		ctx.quadraticCurveTo(22, 16, 38, 24);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(8, 30);
		ctx.quadraticCurveTo(24, 26, 40, 32);
		ctx.stroke();
		// Kopf (massig, kurzer Hals)
		ctx.fillStyle = "#8d6e63";
		roundRect(ctx, 10, 2, 26, 14, 5);
		ctx.fill();
		ctx.strokeStyle = "#3e2723";
		ctx.lineWidth = 2;
		roundRect(ctx, 10, 2, 26, 14, 5);
		ctx.stroke();
		// Rote Augen
		ctx.fillStyle = "#f44336";
		ctx.beginPath();
		ctx.ellipse(18, 8, 3.5, 3, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(30, 8, 3.5, 3, 0, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "enemy_steak_golem", golemCanvas, FRAME_W, FRAME_H);

	// Chicken-Bomber (kompakt, gelb)
	const chickenCanvas = createSpritesheet(1, (ctx) => {
		// Körper (Ei-Form)
		ctx.fillStyle = "#f9c74f";
		roundRect(ctx, 10, 12, 26, 24, 8);
		ctx.fill();
		ctx.strokeStyle = "#d4a017";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 10, 12, 26, 24, 8);
		ctx.stroke();
		// Kopf
		ctx.fillStyle = "#ffe066";
		roundRect(ctx, 13, 3, 20, 14, 5);
		ctx.fill();
		ctx.strokeStyle = "#d4a017";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 13, 3, 20, 14, 5);
		ctx.stroke();
		// Rote Augen (aufgedreht)
		ctx.fillStyle = "#e63946";
		ctx.beginPath();
		ctx.ellipse(18, 9, 3, 3, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(29, 9, 3, 3, 0, 0, Math.PI * 2);
		ctx.fill();
		// Beine (kleine Stummeln)
		ctx.fillStyle = "#d4a017";
		ctx.fillRect(13, 36, 7, 10);
		ctx.fillRect(26, 36, 7, 10);
		// Bombe
		ctx.fillStyle = "#2d2d2d";
		roundRect(ctx, 16, 36, 14, 10, 3);
		ctx.fill();
		ctx.fillStyle = "#e63946";
		ctx.fillRect(21, 33, 4, 5);
		// Funken
		ctx.strokeStyle = "#ffd700";
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(23, 33);
		ctx.lineTo(21, 29);
		ctx.stroke();
	});
	registerTexture(scene, "enemy_chicken_bomber", chickenCanvas, FRAME_W, FRAME_H);

	// Grill-Rival (dunkle Version des Helden)
	const rivalCanvas = createSpritesheet(1, (ctx) => {
		const c: HeroColors = {
			body: "#7b2d00",
			bodyDark: "#3e1000",
			head: "#a05030",
			legs: "#3e1000",
			weapon: "#666",
			eye: "#ffffff",
			highlight: "#cc6633",
		};
		drawHeroBody(ctx, c, 0, 0.2);
	});
	registerTexture(scene, "enemy_grill_rival", rivalCanvas, FRAME_W, FRAME_H);

	// Kebab-Drohne (fliegend, lila)
	const droneCanvas = createSpritesheet(1, (ctx) => {
		// Rotor links
		ctx.fillStyle = "#b0bec5";
		roundRect(ctx, 0, 10, 14, 5, 2);
		ctx.fill();
		// Rotor rechts
		roundRect(ctx, 34, 10, 14, 5, 2);
		ctx.fill();
		// Gehäuse
		ctx.fillStyle = "#7e57c2";
		roundRect(ctx, 10, 8, 26, 20, 6);
		ctx.fill();
		ctx.strokeStyle = "#4527a0";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 10, 8, 26, 20, 6);
		ctx.stroke();
		// Orange Sensor-Augen
		ctx.fillStyle = "#ff6d00";
		ctx.beginPath();
		ctx.ellipse(19, 17, 3.5, 3.5, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.ellipse(29, 17, 3.5, 3.5, 0, 0, Math.PI * 2);
		ctx.fill();
		// Kebab-Spieß hängend unten
		ctx.strokeStyle = "#bcaaa4";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(24, 28);
		ctx.lineTo(24, 44);
		ctx.stroke();
		for (const ky of [32, 38]) {
			ctx.fillStyle = "#e53935";
			ctx.beginPath();
			ctx.ellipse(24, ky, 4, 3, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	});
	registerTexture(scene, "enemy_kebab_drone", droneCanvas, FRAME_W, FRAME_H);
}

// ─── Parallax-Placeholder ─────────────────────────────────────────────────────

export function createParallaxTextures(scene: Phaser.Scene): void {
	if (scene.textures.exists("bg_sky")) {
		return;
	}

	// Himmel — breiter Gradient-Streifen
	const skyCanvas = document.createElement("canvas");
	skyCanvas.width = 4;
	skyCanvas.height = 480;
	const skyCtx = skyCanvas.getContext("2d");
	if (skyCtx !== null) {
		const grad = skyCtx.createLinearGradient(0, 0, 0, 480);
		grad.addColorStop(0, "#1a6fa8");
		grad.addColorStop(0.5, "#5aabdb");
		grad.addColorStop(1, "#a8d8ea");
		skyCtx.fillStyle = grad;
		skyCtx.fillRect(0, 0, 4, 480);
	}
	scene.textures.addCanvas("bg_sky", skyCanvas);

	// Wolken — weichere Formen mit blur-Simulation
	const cloudCanvas = document.createElement("canvas");
	cloudCanvas.width = 512;
	cloudCanvas.height = 120;
	const cloudCtx = cloudCanvas.getContext("2d");
	if (cloudCtx !== null) {
		cloudCtx.clearRect(0, 0, 512, 120);

		const drawCloud = (cx: number, cy: number, r: number, alpha: number): void => {
			cloudCtx.save();
			cloudCtx.globalAlpha = alpha;
			cloudCtx.fillStyle = "#ffffff";
			for (const [ox, oy, or] of [
				[0, 0, r] as [number, number, number],
				[-r * 0.6, r * 0.2, r * 0.7] as [number, number, number],
				[r * 0.6, r * 0.2, r * 0.7] as [number, number, number],
				[0, r * 0.35, r * 0.8] as [number, number, number],
			]) {
				cloudCtx.beginPath();
				cloudCtx.arc(cx + ox, cy + oy, or, 0, Math.PI * 2);
				cloudCtx.fill();
			}
			cloudCtx.restore();
		};

		drawCloud(80, 40, 28, 0.9);
		drawCloud(250, 25, 36, 0.85);
		drawCloud(420, 50, 22, 0.75);
		drawCloud(160, 70, 18, 0.5);
		drawCloud(350, 65, 14, 0.45);
	}
	scene.textures.addCanvas("bg_clouds", cloudCanvas);

	// Zaun + Büsche — weicher, gröber
	const fenceCanvas = document.createElement("canvas");
	fenceCanvas.width = 256;
	fenceCanvas.height = 96;
	const fenceCtx = fenceCanvas.getContext("2d");
	if (fenceCtx !== null) {
		fenceCtx.clearRect(0, 0, 256, 96);

		// Busch-Silhouetten (Dunkelgrün)
		const drawBush = (bx: number, by: number, bw: number, bh: number): void => {
			fenceCtx.fillStyle = "#2d6a26";
			roundRect(fenceCtx, bx, by, bw, bh, bh / 2);
			fenceCtx.fill();
			fenceCtx.fillStyle = "#3d8a34";
			roundRect(fenceCtx, bx + 4, by - 6, bw - 8, bh * 0.7, bh * 0.4);
			fenceCtx.fill();
		};
		drawBush(0, 44, 60, 52);
		drawBush(70, 52, 44, 44);
		drawBush(140, 40, 70, 56);
		drawBush(220, 50, 36, 46);

		// Holz-Zaun
		fenceCtx.fillStyle = "#8B4513";
		fenceCtx.fillRect(0, 60, 256, 6);
		fenceCtx.fillRect(0, 74, 256, 5);
		// Pfosten
		for (let px = 0; px < 256; px += 24) {
			fenceCtx.fillStyle = "#7a3b10";
			fenceCtx.fillRect(px, 52, 8, 44);
			// Pfostenkopf (spitz)
			fenceCtx.fillStyle = "#9b5523";
			fenceCtx.beginPath();
			fenceCtx.moveTo(px, 52);
			fenceCtx.lineTo(px + 4, 46);
			fenceCtx.lineTo(px + 8, 52);
			fenceCtx.closePath();
			fenceCtx.fill();
		}
	}
	scene.textures.addCanvas("bg_fence", fenceCanvas);
}

// ─── Checkpoint-Placeholder (Grillstation) ────────────────────────────────────

export function createCheckpointTextures(scene: Phaser.Scene): void {
	if (scene.textures.exists("checkpoint")) {
		return;
	}
	const canvas = createSpritesheet(2, (ctx, frame) => {
		const active = frame === 1;
		const bodyColor = active ? "#cc5500" : "#888888";
		const rimColor = active ? "#ff8800" : "#aaaaaa";
		const legColor = active ? "#884400" : "#666666";

		// Beine
		ctx.fillStyle = legColor;
		roundRect(ctx, 10, 32, 7, 14, 2);
		ctx.fill();
		roundRect(ctx, 30, 32, 7, 14, 2);
		ctx.fill();

		// Schüssel
		ctx.fillStyle = bodyColor;
		roundRect(ctx, 6, 18, 34, 16, 5);
		ctx.fill();
		// Rand
		ctx.fillStyle = rimColor;
		roundRect(ctx, 6, 16, 34, 6, 3);
		ctx.fill();

		// Deckel
		ctx.fillStyle = active ? "#dd4400" : "#999999";
		roundRect(ctx, 9, 7, 28, 12, 5);
		ctx.fill();
		// Deckel-Griff
		ctx.fillStyle = rimColor;
		roundRect(ctx, 20, 4, 6, 6, 2);
		ctx.fill();

		if (active) {
			// Flammen
			ctx.fillStyle = "#ffcc00";
			ctx.beginPath();
			ctx.ellipse(18, 8, 4, 6, -0.2, 0, Math.PI * 2);
			ctx.fill();
			ctx.beginPath();
			ctx.ellipse(30, 6, 3, 8, 0.2, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#ff6600";
			ctx.beginPath();
			ctx.ellipse(24, 9, 3, 5, 0, 0, Math.PI * 2);
			ctx.fill();
		}
	});
	registerTexture(scene, "checkpoint", canvas, FRAME_W, FRAME_H);
}

// ─── Projektil-Placeholder ────────────────────────────────────────────────────

export function createProjectileTextures(scene: Phaser.Scene): void {
	// Grillmeister — Feuerzunge (langgestreckt)
	const grillmeisterCanvas = createSpritesheet(1, (ctx) => {
		const grad = ctx.createLinearGradient(0, 0, 48, 0);
		grad.addColorStop(0, "#ff6600");
		grad.addColorStop(0.4, "#ffcc00");
		grad.addColorStop(1, "rgba(255,100,0,0)");
		ctx.fillStyle = grad;
		roundRect(ctx, 0, 18, 40, 12, 6);
		ctx.fill();
		// Kern
		ctx.fillStyle = "#fffde7";
		roundRect(ctx, 4, 21, 18, 6, 3);
		ctx.fill();
	});
	registerTexture(scene, "projectile_grillmeister", grillmeisterCanvas, FRAME_W, FRAME_H);

	// Generisches Gegner-Projektil
	const enemyCanvas = createSpritesheet(1, (ctx) => {
		ctx.fillStyle = "#e53935";
		ctx.beginPath();
		ctx.ellipse(24, 24, 10, 8, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#ff8a80";
		ctx.beginPath();
		ctx.ellipse(22, 22, 4, 3, -0.3, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "projectile_enemy", enemyCanvas, FRAME_W, FRAME_H);

	// Smokey — Rauchwolke
	const smokeyCanvas = createSpritesheet(1, (ctx) => {
		ctx.fillStyle = "rgba(100,120,140,0.85)";
		ctx.beginPath();
		ctx.arc(24, 24, 14, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "rgba(160,180,200,0.5)";
		ctx.beginPath();
		ctx.arc(30, 20, 10, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "projectile_smokey", smokeyCanvas, FRAME_W, FRAME_H);

	// Vegan — Gemüsespeer (grün, spitz)
	const veganCanvas = createSpritesheet(1, (ctx) => {
		const grad = ctx.createLinearGradient(0, 0, 48, 0);
		grad.addColorStop(0, "#1b5e20");
		grad.addColorStop(0.5, "#4caf50");
		grad.addColorStop(1, "#81c784");
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.moveTo(0, 24);
		ctx.lineTo(42, 18);
		ctx.lineTo(48, 24);
		ctx.lineTo(42, 30);
		ctx.closePath();
		ctx.fill();
	});
	registerTexture(scene, "projectile_vegan", veganCanvas, FRAME_W, FRAME_H);

	// Baronin — Rotisserie-Lanze (gold-pink)
	const baroninCanvas = createSpritesheet(1, (ctx) => {
		const grad = ctx.createLinearGradient(0, 0, 48, 0);
		grad.addColorStop(0, "#880e4f");
		grad.addColorStop(0.4, "#ffd700");
		grad.addColorStop(1, "rgba(255,215,0,0)");
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.moveTo(0, 24);
		ctx.lineTo(44, 18);
		ctx.lineTo(48, 24);
		ctx.lineTo(44, 30);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = "#fff9c4";
		ctx.beginPath();
		ctx.ellipse(16, 24, 6, 3, 0, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "projectile_baronin", baroninCanvas, FRAME_W, FRAME_H);

	// Flammenwerfer-Spezial (breit, kurze Range)
	const flamethrowerCanvas = createSpritesheet(1, (ctx) => {
		const grad = ctx.createRadialGradient(8, 24, 2, 24, 24, 28);
		grad.addColorStop(0, "#fffde7");
		grad.addColorStop(0.3, "#ff6600");
		grad.addColorStop(0.7, "#e53935");
		grad.addColorStop(1, "rgba(229,57,53,0)");
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.ellipse(22, 24, 26, 18, 0, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "projectile_flamethrower", flamethrowerCanvas, FRAME_W, FRAME_H);

	// Nahkampf-Zange (Melee-Hit-Visualisierung)
	const meleeCanvas = createSpritesheet(1, (ctx) => {
		ctx.strokeStyle = "#b0bec5";
		ctx.lineWidth = 4;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(8, 14);
		ctx.lineTo(36, 14);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(8, 32);
		ctx.lineTo(36, 32);
		ctx.stroke();
		// Sternchen-Flash
		ctx.fillStyle = "#ffd700";
		ctx.beginPath();
		ctx.arc(40, 24, 7, 0, Math.PI * 2);
		ctx.fill();
	});
	registerTexture(scene, "projectile_melee", meleeCanvas, FRAME_W, FRAME_H);

	// HP-Würstchen (Item)
	const hotdogCanvas = createSpritesheet(1, (ctx) => {
		// Brötchen
		ctx.fillStyle = "#f4a261";
		roundRect(ctx, 6, 16, 36, 18, 9);
		ctx.fill();
		ctx.fillStyle = "#e07b39";
		roundRect(ctx, 6, 16, 36, 8, 5);
		ctx.fill();
		// Würstchen
		ctx.fillStyle = "#c0392b";
		roundRect(ctx, 8, 20, 32, 10, 5);
		ctx.fill();
		// Senf-Streifen
		ctx.strokeStyle = "#f1c40f";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(12, 24);
		ctx.quadraticCurveTo(24, 20, 36, 24);
		ctx.stroke();
		// +HP-Symbol
		ctx.fillStyle = "#27ae60";
		ctx.font = "bold 12px sans-serif";
		ctx.textAlign = "center";
		ctx.fillText("+HP", 24, 12);
	});
	registerTexture(scene, "item_hotdog", hotdogCanvas, FRAME_W, FRAME_H);

	// Gasflasche (Explosiv-Objekt)
	const gascanCanvas = createSpritesheet(1, (ctx) => {
		// Tank
		const tankGrad = ctx.createLinearGradient(10, 0, 38, 0);
		tankGrad.addColorStop(0, "#1565c0");
		tankGrad.addColorStop(0.4, "#42a5f5");
		tankGrad.addColorStop(1, "#0d47a1");
		ctx.fillStyle = tankGrad;
		roundRect(ctx, 10, 8, 28, 36, 8);
		ctx.fill();
		ctx.strokeStyle = "#0d47a1";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 10, 8, 28, 36, 8);
		ctx.stroke();
		// Ventil oben
		ctx.fillStyle = "#78909c";
		roundRect(ctx, 18, 2, 12, 8, 3);
		ctx.fill();
		// Warnung-Streifen
		ctx.fillStyle = "#f44336";
		ctx.fillRect(10, 24, 28, 8);
		ctx.fillStyle = "#ffeb3b";
		for (let sx = 10; sx < 38; sx += 8) {
			ctx.fillRect(sx, 24, 4, 8);
		}
		// Ausrufezeichen
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 14px sans-serif";
		ctx.textAlign = "center";
		ctx.fillText("!", 24, 38);
	});
	registerTexture(scene, "object_gascan", gascanCanvas, FRAME_W, FRAME_H);

	// Explodierendes Fass (rotes Ölfass mit Flammen-Symbol)
	const barrelCanvas = createSpritesheet(1, (ctx) => {
		// Fass-Körper (rotes Stahlfass)
		const barrelGrad = ctx.createLinearGradient(8, 0, 40, 0);
		barrelGrad.addColorStop(0, "#b71c1c");
		barrelGrad.addColorStop(0.35, "#ef5350");
		barrelGrad.addColorStop(1, "#7f0000");
		ctx.fillStyle = barrelGrad;
		roundRect(ctx, 8, 6, 32, 38, 5);
		ctx.fill();
		ctx.strokeStyle = "#7f0000";
		ctx.lineWidth = 1.5;
		roundRect(ctx, 8, 6, 32, 38, 5);
		ctx.stroke();

		// Metallringe (oben + unten + Mitte)
		ctx.fillStyle = "#9e9e9e";
		for (const ry of [9, 24, 39]) {
			roundRect(ctx, 6, ry, 36, 4, 1);
			ctx.fill();
		}
		ctx.strokeStyle = "#616161";
		ctx.lineWidth = 0.5;
		for (const ry of [9, 24, 39]) {
			roundRect(ctx, 6, ry, 36, 4, 1);
			ctx.stroke();
		}

		// Flammen-Warnsymbol (oben auf dem Fass)
		ctx.fillStyle = "#ff6d00";
		// Flamme links
		ctx.beginPath();
		ctx.moveTo(17, 22);
		ctx.quadraticCurveTo(14, 16, 18, 13);
		ctx.quadraticCurveTo(17, 18, 20, 16);
		ctx.quadraticCurveTo(20, 12, 23, 10);
		ctx.quadraticCurveTo(22, 16, 25, 14);
		ctx.quadraticCurveTo(28, 10, 27, 15);
		ctx.quadraticCurveTo(30, 12, 29, 17);
		ctx.quadraticCurveTo(31, 22, 24, 23);
		ctx.closePath();
		ctx.fill();

		// Innere Flamme (gelb)
		ctx.fillStyle = "#ffcc00";
		ctx.beginPath();
		ctx.moveTo(20, 22);
		ctx.quadraticCurveTo(18, 18, 21, 15);
		ctx.quadraticCurveTo(21, 18, 23, 16);
		ctx.quadraticCurveTo(25, 13, 24, 17);
		ctx.quadraticCurveTo(26, 22, 23, 22);
		ctx.closePath();
		ctx.fill();

		// Deckel oben
		ctx.fillStyle = "#757575";
		roundRect(ctx, 10, 4, 28, 5, 2);
		ctx.fill();
		ctx.strokeStyle = "#424242";
		ctx.lineWidth = 1;
		roundRect(ctx, 10, 4, 28, 5, 2);
		ctx.stroke();
	});
	registerTexture(scene, "barrel", barrelCanvas, FRAME_W, FRAME_H);

	// ─── Biene (schmal — passt in ~24px Breite bei SPRITE_SCALE 0.5) ────────
	// 2 Frames: Flügel oben / Flügel seitlich — ergibt Flatter-Animation.
	// Gesamte Zeichnung in 26px horizontaler Breite zentriert (cx=24),
	// damit die Biene nach Scale (0.5) nur ~13px breit wirkt.
	const beeCanvas = createSpritesheet(2, (ctx, frame) => {
		const wingUp = frame === 0;
		// Mittelpunkt der Biene (horizontal zentriert im 48px-Frame)
		const cx = 24;

		// Stachel (links/hinten am Körper)
		ctx.fillStyle = "#353541";
		ctx.beginPath();
		ctx.moveTo(cx - 9, 30);
		ctx.lineTo(cx - 14, 34);
		ctx.lineTo(cx - 9, 33);
		ctx.closePath();
		ctx.fill();

		// Körper (gelb-orange, oval — nur 20px breit)
		const bodyGrad = ctx.createLinearGradient(cx - 10, 18, cx + 10, 18);
		bodyGrad.addColorStop(0, "#E28F2B");
		bodyGrad.addColorStop(0.4, "#FFD751");
		bodyGrad.addColorStop(1, "#FABA2D");
		ctx.fillStyle = bodyGrad;
		roundRect(ctx, cx - 10, 18, 20, 22, 7);
		ctx.fill();
		ctx.strokeStyle = "#8B5E00";
		ctx.lineWidth = 1;
		roundRect(ctx, cx - 10, 18, 20, 22, 7);
		ctx.stroke();

		// Schwarze Streifen (3 Querstreifen)
		for (const sy of [22, 28, 34]) {
			ctx.save();
			ctx.beginPath();
			roundRect(ctx, cx - 10, 18, 20, 22, 7);
			ctx.clip();
			ctx.fillStyle = "rgba(40,40,50,0.72)";
			ctx.fillRect(cx - 10, sy, 20, 3);
			ctx.restore();
		}

		// Kopf (dunkelgrau, kleiner Kreis — rechts am Körper)
		ctx.fillStyle = "#353541";
		ctx.beginPath();
		ctx.ellipse(cx + 9, 24, 6, 5, 0.15, 0, Math.PI * 2);
		ctx.fill();

		// Augen
		ctx.fillStyle = "#FFFFFF";
		ctx.beginPath();
		ctx.ellipse(cx + 11, 22, 2.2, 2.2, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#1a1a1a";
		ctx.beginPath();
		ctx.ellipse(cx + 12, 22, 1.1, 1.1, 0, 0, Math.PI * 2);
		ctx.fill();

		// Fühler (kurz, kompakt)
		ctx.strokeStyle = "#353541";
		ctx.lineWidth = 1.2;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(cx + 9, 19);
		ctx.quadraticCurveTo(cx + 13, 14, cx + 16, 13);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(cx + 7, 19);
		ctx.quadraticCurveTo(cx + 10, 13, cx + 12, 11);
		ctx.stroke();
		ctx.fillStyle = "#353541";
		ctx.beginPath();
		ctx.arc(cx + 16, 13, 1.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(cx + 12, 11, 1.5, 0, Math.PI * 2);
		ctx.fill();

		// Flügel — kompakt, nach oben, schmal
		const wingOffY = wingUp ? -8 : -3;
		const wGrad = ctx.createLinearGradient(cx - 8, 10, cx + 8, 10);
		wGrad.addColorStop(0, "rgba(255,255,255,0.88)");
		wGrad.addColorStop(1, "rgba(180,195,210,0.55)");
		ctx.fillStyle = wGrad;
		ctx.strokeStyle = "rgba(130,150,170,0.65)";
		ctx.lineWidth = 0.7;
		// Linker Flügel
		ctx.beginPath();
		ctx.ellipse(cx - 5, 20 + wingOffY, 7, 4, -0.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		// Rechter Flügel
		ctx.beginPath();
		ctx.ellipse(cx + 3, 20 + wingOffY, 7, 4, 0.4, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();

		// Beinchen (3, kurz)
		ctx.strokeStyle = "#353541";
		ctx.lineWidth = 0.9;
		for (const [lx, ly, la] of [
			[cx - 7, 30, -0.4] as [number, number, number],
			[cx - 5, 34, -0.1] as [number, number, number],
			[cx - 7, 38, 0.3] as [number, number, number],
		]) {
			ctx.save();
			ctx.translate(lx, ly);
			ctx.rotate(la);
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(-5, 3);
			ctx.stroke();
			ctx.restore();
		}
	});
	registerTexture(scene, "enemy_bee", beeCanvas, FRAME_W, FRAME_H);
}
