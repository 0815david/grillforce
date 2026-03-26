import type Phaser from "phaser";
import VirtualJoyStick from "phaser3-rex-plugins/plugins/virtualjoystick.js";

export interface PlayerInput {
	left: boolean;
	right: boolean;
	jump: boolean;
	duck: boolean;
}

/** Global event key — UIScene publiziert, GameScene konsumiert */
export const TOUCH_INPUT_EVENT = "touch:input" as const;

const BTN_RADIUS = 36;
const BTN_ALPHA_IDLE = 0.5;
const BTN_ALPHA_DOWN = 0.85;
const JOYSTICK_RADIUS = 56;
const JOYSTICK_BASE_ALPHA = 0.4;
const JOYSTICK_THUMB_ALPHA = 0.75;
const MARGIN = 24;

// VirtualJoystick.createCursorKeys() gibt nur {up,down,left,right} zurück —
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
 * TouchControls — Virtual Joystick + Action-Buttons für Mobile.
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

	private jumpDown = false;
	private duckDown = false;

	public readonly active: boolean;

	public constructor(scene: Phaser.Scene) {
		this.scene = scene;
		this.active = isTouchDevice();

		const { width, height } = scene.scale;

		// Joystick — links unten
		const joyX = MARGIN + JOYSTICK_RADIUS;
		const joyY = height - MARGIN - JOYSTICK_RADIUS;

		const base = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS, 0xffffff, JOYSTICK_BASE_ALPHA)
			.setScrollFactor(0)
			.setDepth(200)
			.setVisible(this.active);

		const thumb = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS * 0.5, 0xffa500, JOYSTICK_THUMB_ALPHA)
			.setScrollFactor(0)
			.setDepth(201)
			.setVisible(this.active);

		this.joystick = new VirtualJoyStick(scene, {
			x: joyX,
			y: joyY,
			radius: JOYSTICK_RADIUS,
			base,
			thumb,
			dir: "left&right",
			fixed: true,
			enable: this.active,
		});

		this.joystickCursors = this.joystick.createCursorKeys() as unknown as JoystickCursorKeys;

		// Buttons — rechts unten
		const btnJumpX = width - MARGIN - BTN_RADIUS;
		const btnJumpY = height - MARGIN - BTN_RADIUS * 2 - MARGIN * 0.5;
		const btnDuckX = width - MARGIN - BTN_RADIUS;
		const btnDuckY = height - MARGIN - BTN_RADIUS;

		this.makeButton(scene, btnJumpX, btnJumpY, "JUMP", 0x44aaff, (down) => {
			this.jumpDown = down;
		});
		this.makeButton(scene, btnDuckX, btnDuckY, "DUCK", 0xffaa00, (down) => {
			this.duckDown = down;
		});

		// Jeden Frame den Input-State publizieren
		scene.events.on("update", this.publishInput, this);
		scene.events.once("shutdown", this.destroy, this);
	}

	public getInput(): PlayerInput {
		return {
			left: this.joystickCursors.left?.isDown ?? false,
			right: this.joystickCursors.right?.isDown ?? false,
			jump: this.jumpDown,
			duck: this.duckDown,
		};
	}

	public destroy(): void {
		this.scene.events.off("update", this.publishInput, this);
		this.joystick.destroy();
	}

	// ─── Privat ──────────────────────────────────────────────────────────────────

	private publishInput(): void {
		this.scene.game.events.emit(TOUCH_INPUT_EVENT, this.getInput());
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

		scene.add
			.text(x, y, label, {
				fontSize: "11px",
				color: "#ffffff",
				fontFamily: "monospace",
				fontStyle: "bold",
			})
			.setOrigin(0.5, 0.5)
			.setScrollFactor(0)
			.setDepth(201);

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
