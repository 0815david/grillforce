import { SaveManager } from "@/save/SaveManager";
import type Phaser from "phaser";

/**
 * SFX-Keys — mapping auf die in PreloadScene geladenen Audio-Schlüssel.
 * Kenney Platformer Sounds (CC0) werden als Basis verwendet.
 * Sobald eigene Assets vorhanden sind, einfach die Keys austauschen.
 */
export const SFX_KEYS = {
	// Bewegung
	JUMP: "sfx_jump",
	JUMP_HIGH: "sfx_jump_high",
	LAND: "sfx_bump",
	// Kampf
	SHOOT: "sfx_throw",
	HIT: "sfx_hurt",
	EXPLOSION: "sfx_disappear",
	// UI / Checkpoint
	CHECKPOINT: "sfx_gem",
	UI_SELECT: "sfx_select",
	COIN: "sfx_coin",
	// Held-Tod (kein eigener Key — wir nutzen sfx_hurt tiefer)
	HERO_DEATH: "sfx_hurt",
} as const;

export type SfxKey = (typeof SFX_KEYS)[keyof typeof SFX_KEYS];

/**
 * Musik-Keys — Platzhalter.
 * Im Moment keine Musik-Files vorhanden → Tracks werden mit Stille-Dummy registriert.
 * Sobald echte Tracks da sind, Keys in PreloadScene und hier synchron halten.
 */
export const MUSIC_KEYS = {
	MENU: "music_menu",
	LEVEL1: "music_level1",
	LEVEL2: "music_level2",
	BOSS: "music_boss",
} as const;

export type MusicKey = (typeof MUSIC_KEYS)[keyof typeof MUSIC_KEYS];

/**
 * AudioManager — Singleton.
 *
 * Abstrahiert Phaser's SoundManager:
 * - Liest musicVolume + sfxVolume aus dem SaveState
 * - Stellt `playSfx()` und `playMusic()` / `stopMusic()` bereit
 * - Ist Scene-agnostisch: wird mit der aktuellen Scene initialisiert
 *
 * Nutzung:
 *   AudioManager.getInstance().init(scene, settings);
 *   AudioManager.getInstance().playSfx(SFX_KEYS.JUMP);
 */
export class AudioManager {
	private static instance: AudioManager | null = null;

	private scene: Phaser.Scene | null = null;
	private musicVolume = 0.7;
	private sfxVolume = 1.0;
	private currentMusic: Phaser.Sound.BaseSound | null = null;
	private currentMusicKey: MusicKey | null = null;

	private constructor() {}

	public static getInstance(): AudioManager {
		if (AudioManager.instance === null) {
			AudioManager.instance = new AudioManager();
		}
		return AudioManager.instance;
	}

	/**
	 * Muss zu Beginn jeder Scene aufgerufen werden die Audio abspielen will.
	 * Liest die aktuellen Settings frisch aus dem SaveState.
	 */
	public async init(scene: Phaser.Scene): Promise<void> {
		this.scene = scene;
		const state = await SaveManager.getInstance().load();
		this.musicVolume = state.settings.musicVolume;
		this.sfxVolume = state.settings.sfxVolume;

		// Laufende Musik-Lautstärke aktualisieren
		if (this.currentMusic !== null && "setVolume" in this.currentMusic) {
			(this.currentMusic as Phaser.Sound.WebAudioSound).setVolume(this.musicVolume);
		}
	}

	/**
	 * Spielt einen einmaligen SFX ab — feuern und vergessen.
	 * Gibt lautlos auf wenn der Sound-Key nicht geladen ist.
	 */
	public playSfx(key: SfxKey, volumeScale = 1.0): void {
		if (this.scene === null) {
			return;
		}
		try {
			this.scene.sound.play(key, { volume: this.sfxVolume * volumeScale });
		} catch {
			// Asset nicht geladen — kein Crash, nur leise
		}
	}

	/**
	 * Startet Hintergrundmusik (Loop).
	 * Wechselt smooth: aktuelle Musik stoppt, neue startet.
	 * Keine Cross-Fade — dafür wäre Howler nötig, das lohnt erst mit echten Assets.
	 */
	public playMusic(key: MusicKey): void {
		if (this.scene === null) {
			return;
		}
		// Gleicher Track bereits aktiv → nichts tun
		if (this.currentMusicKey === key && this.currentMusic?.isPlaying) {
			return;
		}
		this.stopMusic();
		try {
			this.currentMusic = this.scene.sound.add(key, {
				volume: this.musicVolume,
				loop: true,
			});
			this.currentMusic.play();
			this.currentMusicKey = key;
		} catch {
			// Kein Musik-Asset vorhanden → kein Crash
			this.currentMusic = null;
			this.currentMusicKey = null;
		}
	}

	/** Stoppt laufende Hintergrundmusik. */
	public stopMusic(): void {
		if (this.currentMusic !== null) {
			try {
				this.currentMusic.stop();
				this.currentMusic.destroy();
			} catch {
				// ignore
			}
			this.currentMusic = null;
			this.currentMusicKey = null;
		}
	}

	/** Setzt neue Musik-Lautstärke + persistiert in SaveState. */
	public async setMusicVolume(volume: number): Promise<void> {
		this.musicVolume = Math.max(0, Math.min(1, volume));
		if (this.currentMusic !== null && "setVolume" in this.currentMusic) {
			(this.currentMusic as Phaser.Sound.WebAudioSound).setVolume(this.musicVolume);
		}
		await this.persistSettings();
	}

	/** Setzt neue SFX-Lautstärke + persistiert in SaveState. */
	public async setSfxVolume(volume: number): Promise<void> {
		this.sfxVolume = Math.max(0, Math.min(1, volume));
		await this.persistSettings();
	}

	public getMusicVolume(): number {
		return this.musicVolume;
	}

	public getSfxVolume(): number {
		return this.sfxVolume;
	}

	// ─── Privat ───────────────────────────────────────────────────────────────

	private async persistSettings(): Promise<void> {
		const mgr = SaveManager.getInstance();
		const state = await mgr.load();
		state.settings.musicVolume = this.musicVolume;
		state.settings.sfxVolume = this.sfxVolume;
		await mgr.save(state);
	}
}
