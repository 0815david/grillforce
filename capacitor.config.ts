import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
	appId: "de.grillforce.game",
	appName: "GrillForce",
	webDir: "dist",
	android: {
		allowMixedContent: false,
		captureInput: true,
		webContentsDebuggingEnabled: false,
	},
	plugins: {
		SplashScreen: {
			launchShowDuration: 0,
		},
		ScreenOrientation: {
			default: "landscape",
		},
	},
};

export default config;
