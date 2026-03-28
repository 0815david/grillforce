import type Phaser from "phaser";
import VirtualJoyStick from "phaser3-rex-plugins/plugins/virtualjoystick.js";

export interface PlayerInput {
	left: boolean;
	right: boolean;
	jump: boolean;
	duck: boolean;
	shoot: boolean;
	special: boolean;
}

/** Global event key — UIScene publiziert, GameScene konsumiert */
export const TOUCH_INPUT_EVENT = "touch:input" as const;

const BTN_RADIUS = 44;
const BTN_ALPHA_IDLE = 0.5;
const BTN_ALPHA_DOWN = 0.9;
const JOYSTICK_RADIUS = 64;
const JOYSTICK_BASE_ALPHA = 0.35;
const JOYSTICK_THUMB_ALPHA = 0.75;
const MARGIN = 20;

// VirtualJoystick.createCursorKeys() gibt {up,down,left,right} zurück —
// kein space/shift wie Phaser.Types.Input.Keyboard.CursorKeys.
interface JoystickCursorKeys {
	up: Phaser.Input.Keyboard.Key;
	down: Phaser.Input.Keyboard.Key;
	left: Phaser.Input.Keyboard.Key;
	right: Phaser.Input.Keyboard.Key;
}

/**
 * Zuverlässige Touch-Erkennung — device.input.touch ist in Capacitor-WebViews
 * oft false. navigator.maxTouchPoints ist der W3C-Standard und funktioniert
 * in Android-WebView korrekt.
 */
export function isTouchDevice(): boolean {
	return navigator.maxTouchPoints > 0;
}

/**
 * TouchControls — Virtual Joystick (4-Richtungen) + SHOOT-Button für Mobile.
 *
 * Layout:
 *   Links unten:  Joystick — links/rechts = Bewegung, oben = Sprung, unten = Ducken
 *   Rechts unten: SHOOT-Button (für M2 vorbereitet)
 *
 * Sitzt in der UIScene (keine Kamera, kein Scroll) — Positionen stimmen immer.
 * Publiziert den Input-State via game.events (globaler EventBus) als TOUCH_INPUT_EVENT.
 * GameScene konsumiert den Event und merged ihn mit Keyboard-Input.
 *
 * Auf Desktop (maxTouchPoints === 0) werden keine Controls erzeugt.
 */
export class TouchControls {
	private readonly joystick: VirtualJoyStick;
	private readonly joystickCursors: JoystickCursorKeys;
	private readonly scene: Phaser.Scene;

	private shootDown = false;
	private specialDown = false;
	private destroyed = false;

	/** Alle Touch-GameObjects — werden bei resize() neu positioniert */
	private readonly allObjects: Phaser.GameObjects.GameObject[] = [];

	public readonly active: boolean;

	public constructor(scene: Phaser.Scene) {
		this.scene = scene;
		this.active = isTouchDevice();

		const { width, height } = scene.scale;

		// ── Joystick — links unten ──────────────────────────────────────────────
		const joyX = MARGIN + JOYSTICK_RADIUS;
		const joyY = height - MARGIN - JOYSTICK_RADIUS;

		const base = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS, 0xffffff, JOYSTICK_BASE_ALPHA)
			.setScrollFactor(0)
			.setDepth(200)
			.setVisible(this.active);

		const thumb = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS * 0.45, 0xff8800, JOYSTICK_THUMB_ALPHA)
			.setScrollFactor(0)
			.setDepth(201)
			.setVisible(this.active);

		this.allObjects.push(base, thumb);

		this.joystick = new VirtualJoyStick(scene, {
			x: joyX,
			y: joyY,
			radius: JOYSTICK_RADIUS,
			base,
			thumb,
			dir: "4dir", // oben/unten/links/rechts
			fixed: true,
			enable: this.active,
		});

		this.joystickCursors = this.joystick.createCursorKeys() as unknown as JoystickCursorKeys;

		// Richtungspfeile als visuelle Hilfe
		if (this.active) {
			this.drawDpadHints(scene, joyX, joyY, JOYSTICK_RADIUS);
		}

		// ── SHOOT-Button — rechts unten ─────────────────────────────────────────
		const shootX = width - MARGIN - BTN_RADIUS;
		const shootY = height - MARGIN - BTN_RADIUS;

		this.makeButton(scene, shootX, shootY, "SHOOT", 0xff3333, (down) => {
			this.shootDown = down;
		});

		// ── SPECIAL-Button — rechts unten, über SHOOT ────────────────────────────
		const specialX = width - MARGIN - BTN_RADIUS;
		const specialY = height - MARGIN - BTN_RADIUS * 3;

		this.makeButton(scene, specialX, specialY, "SPEZ", 0xff8800, (down) => {
			this.specialDown = down;
		});

		// Jeden Frame den Input-State publizieren
		scene.events.on("update", this.publishInput, this);
		// Kein shutdown-Listener hier — UIScene ist verantwortlich für destroy()
	}

	/**
	 * Muss bei Scale-Resize aufgerufen werden damit Controls neu positioniert werden.
	 * Einfachste Strategie: alle alten GameObjects zerstoeren + neu aufbauen.
	 */
	public resize(): void {
		if (!this.active || this.destroyed) {
			return;
		}
		// Alle alten Objekte entfernen (Joystick-Base/Thumb destroyen sich selbst via joystick.destroy)
		for (const obj of this.allObjects) {
			if (obj.active) {
				obj.destroy();
			}
		}
		this.allObjects.length = 0;

		const { width, height } = this.scene.scale;

		const joyX = MARGIN + JOYSTICK_RADIUS;
		const joyY = height - MARGIN - JOYSTICK_RADIUS;

		const base = this.scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS, 0xffffff, JOYSTICK_BASE_ALPHA)
			.setScrollFactor(0)
			.setDepth(200);
		const thumb = this.scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS * 0.45, 0xff8800, JOYSTICK_THUMB_ALPHA)
			.setScrollFactor(0)
			.setDepth(201);
		this.allObjects.push(base, thumb);

		// VirtualJoyStick Base + Thumb live austauschen
		this.joystick.setPosition(joyX, joyY);
		// eslint-disable-next-line @typescript-eslint/no-unsafe-call
		(this.joystick as unknown as { setBase: (b: Phaser.GameObjects.GameObject) => void }).setBase?.(
			base,
		);

		this.drawDpadHints(this.scene, joyX, joyY, JOYSTICK_RADIUS);

		const shootX = width - MARGIN - BTN_RADIUS;
		const shootY = height - MARGIN - BTN_RADIUS;
		this.makeButton(this.scene, shootX, shootY, "SHOOT", 0xff3333, (down) => {
			this.shootDown = down;
		});

		const specialX = width - MARGIN - BTN_RADIUS;
		const specialY = height - MARGIN - BTN_RADIUS * 3;
		this.makeButton(this.scene, specialX, specialY, "SPEZ", 0xff8800, (down) => {
			this.specialDown = down;
		});
	}

	public getInput(): PlayerInput {
		return {
			left: this.joystickCursors.left?.isDown ?? false,
			right: this.joystickCursors.right?.isDown ?? false,
			jump: this.joystickCursors.up?.isDown ?? false,
			duck: this.joystickCursors.down?.isDown ?? false,
			shoot: this.shootDown,
			special: this.specialDown,
		};
	}

	public destroy(): void {
		if (this.destroyed) {
			return;
		}
		this.destroyed = true;
		this.scene.events.off("update", this.publishInput, this);
		this.joystick.destroy();
	}

	// ─── Privat ──────────────────────────────────────────────────────────────────

	private publishInput(): void {
		this.scene.game.events.emit(TOUCH_INPUT_EVENT, this.getInput());
	}

	/** Kleine Dreieck-Pfeile um den Joystick als Orientierungshilfe */
	private drawDpadHints(scene: Phaser.Scene, cx: number, cy: number, r: number): void {
		const dist = r * 0.72;
		const size = 8;
		const alpha = 0.35;
		const color = 0xffffff;

		// Oben — Sprung
		scene.add
			.triangle(cx, cy - dist, 0, size, size, -size, -size, -size, color, alpha)
			.setScrollFactor(0)
			.setDepth(202);
		// Unten — Ducken
		scene.add
			.triangle(cx, cy + dist, 0, -size, size, size, -size, size, color, alpha)
			.setScrollFactor(0)
			.setDepth(202);
		// Links
		scene.add
			.triangle(cx - dist, cy, size, -size, size, size, -size, 0, color, alpha)
			.setScrollFactor(0)
			.setDepth(202);
		// Rechts
		scene.add
			.triangle(cx + dist, cy, -size, -size, -size, size, size, 0, color, alpha)
			.setScrollFactor(0)
			.setDepth(202);
	}

	private makeButton(
		scene: Phaser.Scene,
		x: number,
		y: number,
		label: string,
		color: number,
		onState: (down: boolean) => void,
	): void {
		if (!this.active) {
			return;
		}

		const circle = scene.add
			.circle(x, y, BTN_RADIUS, color, BTN_ALPHA_IDLE)
			.setScrollFactor(0)
			.setDepth(200)
			.setInteractive();

		const text = scene.add
			.text(x, y, label, {
				fontSize: "12px",
				color: "#ffffff",
				fontFamily: "monospace",
				fontStyle: "bold",
			})
			.setOrigin(0.5, 0.5)
			.setScrollFactor(0)
			.setDepth(201);

		this.allObjects.push(circle, text);

		circle.on("pointerdown", () => {
			circle.setAlpha(BTN_ALPHA_DOWN);
			onState(true);
		});
		circle.on("pointerup", () => {
			circle.setAlpha(BTN_ALPHA_IDLE);
			onState(false);
		});
		circle.on("pointerout", () => {
			circle.setAlpha(BTN_ALPHA_IDLE);
			onState(false);
		});
	}
}
