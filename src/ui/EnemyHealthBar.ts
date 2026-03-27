import { DEPTH } from "@/config/constants";
import type Phaser from "phaser";

const BAR_W = 32;
const BAR_H = 4;
const BAR_OFFSET_Y = -30; // Pixel über dem Sprite-Mittelpunkt
const COLOR_BG = 0x330000;
const COLOR_FULL = 0x44ff44;
const COLOR_LOW = 0xff4444; // unter 30% HP

/**
 * EnemyHealthBar — kleiner HP-Balken über einem Gegner-Sprite.
 *
 * Sitzt in der GameScene (scrollt mit der Kamera mit).
 * Wird jeden Frame über `update()` synchronisiert.
 * Wird bei Tod via `destroy()` entfernt.
 */
export class EnemyHealthBar {
	private readonly bg: Phaser.GameObjects.Rectangle;
	private readonly bar: Phaser.GameObjects.Rectangle;

	public constructor(
		scene: Phaser.Scene,
		private readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
	) {
		const x = sprite.x;
		const y = sprite.y + BAR_OFFSET_Y;

		// Hintergrund (dunkelrot)
		this.bg = scene.add
			.rectangle(x, y, BAR_W, BAR_H, COLOR_BG)
			.setDepth(DEPTH.UI - 1)
			.setOrigin(0.5, 0.5);

		// Vordergrund (grüner Balken)
		this.bar = scene.add
			.rectangle(x - BAR_W / 2, y, BAR_W, BAR_H, COLOR_FULL)
			.setDepth(DEPTH.UI)
			.setOrigin(0, 0.5);
	}

	/**
	 * Jeden Frame aufrufen — synchronisiert Position + Breite mit dem Sprite.
	 */
	public update(hp: number, maxHp: number): void {
		const x = this.sprite.x;
		const y = this.sprite.y + BAR_OFFSET_Y;

		this.bg.setPosition(x, y);
		this.bar.setPosition(x - BAR_W / 2, y);

		const ratio = maxHp > 0 ? Math.max(0, hp / maxHp) : 0;
		this.bar.setSize(BAR_W * ratio, BAR_H);
		this.bar.setFillStyle(ratio <= 0.3 ? COLOR_LOW : COLOR_FULL);
	}

	public destroy(): void {
		this.bg.destroy();
		this.bar.destroy();
	}
}
