import { BootScene } from "@/scenes/BootScene";
import { CutsceneScene } from "@/scenes/CutsceneScene";
import { GameScene } from "@/scenes/GameScene";
import { HeroSelectScene } from "@/scenes/HeroSelectScene";
import { MenuScene } from "@/scenes/MenuScene";
import { PauseScene } from "@/scenes/PauseScene";
import { PreloadScene } from "@/scenes/PreloadScene";
import { SettingsScene } from "@/scenes/SettingsScene";
import { UIScene } from "@/scenes/UIScene";
import Phaser from "phaser";

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
	type: Phaser.AUTO,
	width: 854,
	height: 480,
	backgroundColor: "#0a0500",
	physics: {
		default: "arcade",
		arcade: {
			gravity: { x: 0, y: 800 },
			debug: false,
		},
	},
	scale: {
		mode: Phaser.Scale.FIT,
		autoCenter: Phaser.Scale.CENTER_BOTH,
	},
	scene: [
		BootScene,
		PreloadScene,
		MenuScene,
		HeroSelectScene,
		GameScene,
		UIScene,
		CutsceneScene,
		PauseScene,
		SettingsScene,
	],
	render: {
		pixelArt: false,
		antialias: true,
		antialiasGL: true,
	},
	input: {
		activePointers: 3,
	},
};
