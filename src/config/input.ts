// Input-Mapping — einziger Ort wo Tastenbelegung steht
// GameScene fragt nur InputManager — nie direkt Keyboard oder Touch

export interface InputState {
	left: boolean;
	right: boolean;
	jump: boolean;
	attack: boolean;
	special: boolean;
	pause: boolean;
}

export const DEFAULT_INPUT_STATE: InputState = {
	left: false,
	right: false,
	jump: false,
	attack: false,
	special: false,
	pause: false,
};

// Keyboard-Bindings (Phaser KeyCodes)
export const KEY_BINDINGS = {
	LEFT: ["LEFT", "A"],
	RIGHT: ["RIGHT", "D"],
	JUMP: ["UP", "W", "SPACE"],
	ATTACK: ["Z", "CTRL"],
	SPECIAL: ["X", "SHIFT"],
	PAUSE: ["ESC", "P"],
} as const;
