/**
 * HapticHelper — kapselt @capacitor/haptics.
 *
 * Gibt lautlos auf wenn Haptics nicht verfügbar sind (Web / Desktop).
 * Liest `settings.hapticEnabled` aus dem SaveState — wird einmalig beim Aufruf
 * gecacht damit jeder Frame kein async-await braucht.
 *
 * Nutzung:
 *   await HapticHelper.init(); // einmal pro Session/Scene
 *   HapticHelper.impact();     // bei Treffer
 *   HapticHelper.heavy();      // bei Explosion
 */

// Dynamischer Import — vermeidet Fehler in Browsern wo Capacitor fehlt
let hapticsAvailable = false;
let hapticEnabled = true;

// Lazy-Initialisierung des Plugins
let HapticsPlugin: typeof import("@capacitor/haptics").Haptics | null = null;
let ImpactStyle: typeof import("@capacitor/haptics").ImpactStyle | null = null;

async function loadPlugin(): Promise<void> {
	if (HapticsPlugin !== null) {
		return;
	}
	try {
		const mod = await import("@capacitor/haptics");
		HapticsPlugin = mod.Haptics;
		ImpactStyle = mod.ImpactStyle;
		hapticsAvailable = true;
	} catch {
		hapticsAvailable = false;
	}
}

export const HapticHelper = {
	/**
	 * Initialisiert das Plugin + lädt hapticEnabled aus SaveState.
	 * Muss einmal pro Game-Session aufgerufen werden.
	 */
	async init(enabled: boolean): Promise<void> {
		hapticEnabled = enabled;
		await loadPlugin();
	},

	/** Kurzes, leichtes Feedback — z.B. Treffer auf Gegner */
	impact(): void {
		if (!(hapticsAvailable && hapticEnabled) || HapticsPlugin === null || ImpactStyle === null) {
			return;
		}
		void HapticsPlugin.impact({ style: ImpactStyle.Light });
	},

	/** Mittleres Feedback — z.B. Spieler getroffen */
	medium(): void {
		if (!(hapticsAvailable && hapticEnabled) || HapticsPlugin === null || ImpactStyle === null) {
			return;
		}
		void HapticsPlugin.impact({ style: ImpactStyle.Medium });
	},

	/** Starkes Feedback — z.B. Explosion, Boss-Treffer */
	heavy(): void {
		if (!(hapticsAvailable && hapticEnabled) || HapticsPlugin === null || ImpactStyle === null) {
			return;
		}
		void HapticsPlugin.impact({ style: ImpactStyle.Heavy });
	},
};
