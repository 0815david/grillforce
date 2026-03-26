import type Phaser from "phaser";
import VirtualJoyStick from "phaser3-rex-plugins/plugins/virtualjoystick.js";

export interface PlayerInput {
	left: boolean;
	right: boolean;
	jump: boolean;
	duck: boolean;
}

const BTN_RADIUS = 30;
const BTN_ALPHA_IDLE = 0.5;
const BTN_ALPHA_DOWN = 0.85;
const JOYSTICK_RADIUS = 50;
const JOYSTICK_BASE_ALPHA = 0.4;
const JOYSTICK_THUMB_ALPHA = 0.7;
const MARGIN = 20;

/**
 * TouchControls — Virtual Joystick + Action-Buttons für Mobile.
 *
 * Erzeugt alle UI-Elemente im übergebenen Scene-Kontext (UIScene oder GameScene).
 * Gibt via getInput() einen einheitlichen PlayerInput zurück — identisch zum
 * Keyboard-Input in GameScene, sodass Player.update() nichts davon weiß.
 *
 * Nur sichtbar wenn das Gerät Touch unterstützt (isMobile()).
 */
// VirtualJoystick.createCursorKeys() gibt nur {up,down,left,right} zurück —
// kein space/shift wie Phaser.Types.Input.Keyboard.CursorKeys.
interface JoystickCursorKeys {
	up: Phaser.Input.Keyboard.Key;
	down: Phaser.Input.Keyboard.Key;
	left: Phaser.Input.Keyboard.Key;
	right: Phaser.Input.Keyboard.Key;
}

export class TouchControls {
	private readonly joystick: VirtualJoyStick;
	private readonly joystickCursors: JoystickCursorKeys;

	private jumpDown = false;
	private duckDown = false;

	private readonly visible: boolean;

	public constructor(scene: Phaser.Scene) {
		this.visible = scene.sys.game.device.input.touch;

		const { width, height } = scene.scale;

		// Joystick — links unten
		const joyX = MARGIN + JOYSTICK_RADIUS + BTN_RADIUS;
		const joyY = height - MARGIN - JOYSTICK_RADIUS - BTN_RADIUS;

		const base = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS, 0xffffff, JOYSTICK_BASE_ALPHA)
			.setScrollFactor(0)
			.setDepth(200)
			.setVisible(this.visible);

		const thumb = scene.add
			.circle(joyX, joyY, JOYSTICK_RADIUS * 0.5, 0xffa500, JOYSTICK_THUMB_ALPHA)
			.setScrollFactor(0)
			.setDepth(201)
			.setVisible(this.visible);

		this.joystick = new VirtualJoyStick(scene, {
			x: joyX,
			y: joyY,
			radius: JOYSTICK_RADIUS,
			base,
			thumb,
			dir: "left&right",
			fixed: true,
			enable: this.visible,
		});

		// createCursorKeys() liefert left/right basierend auf Joystick-Richtung
		this.joystickCursors = this.joystick.createCursorKeys();

		// Buttons — rechts unten
		const btnJumpX = width - MARGIN - BTN_RADIUS;
		const btnJumpY = height - MARGIN - BTN_RADIUS - BTN_RADIUS * 2 - 10;
		const btnDuckX = width - MARGIN - BTN_RADIUS;
		const btnDuckY = height - MARGIN - BTN_RADIUS;

		this.makeButton(scene, btnJumpX, btnJumpY, "JUMP", 0x44aaff, (down) => {
			this.jumpDown = down;
		});

		this.makeButton(scene, btnDuckX, btnDuckY, "DUCK", 0xffaa00, (down) => {
			this.duckDown = down;
		});
	}

	public getInput(): PlayerInput {
		return {
			left: this.joystickCursors.left?.isDown ?? false,
			right: this.joystickCursors.right?.isDown ?? false,
			jump: this.jumpDown,
			duck: this.duckDown,
		};
	}

	public isActive(): boolean {
		return this.visible;
	}

	public destroy(): void {
		this.joystick.destroy();
	}

	// ─── Helpers ────────────────────────────────────────────────────────────────

	private makeButton(
		scene: Phaser.Scene,
		x: number,
		y: number,
		label: string,
		color: number,
		onState: (down: boolean) => void,
	): void {
		if (!this.visible) {
			return;
		}

		const circle = scene.add
			.circle(x, y, BTN_RADIUS, color, BTN_ALPHA_IDLE)
			.setScrollFactor(0)
			.setDepth(200)
			.setInteractive();

		scene.add
			.text(x, y, label, { fontSize: "10px", color: "#ffffff", fontFamily: "monospace" })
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
