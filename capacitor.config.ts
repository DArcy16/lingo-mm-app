/** @format */

import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
	appId: "com.lingomm.app",
	appName: "Lingo MM",
	webDir: "out",
	server: {
		// url: "https://lingo-mm.vercel.app/",
		androidScheme: "https",
		// cleartext: false,
	},
	android: {
		allowMixedContent: false,
		captureInput: true,
		webContentsDebuggingEnabled: false,
	},
	plugins: {
		SplashScreen: {
			launchShowDuration: 1200,
			launchAutoHide: true,
			backgroundColor: "#006D77",
			androidSplashResourceName: "splash",
			androidScaleType: "CENTER_CROP",
			showSpinner: false,
		},
		StatusBar: {
			overlaysWebView: false,
			style: "DARK",
			backgroundColor: "#006D77",
		},
	},
};

export default config;
