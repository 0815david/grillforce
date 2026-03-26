import { defineConfig } from "vite";

export default defineConfig({
	base: "./",
	build: {
		outDir: "dist",
		assetsDir: "assets",
		sourcemap: true,
		target: "es2020",
		rollupOptions: {
			output: {
				manualChunks: {
					phaser: ["phaser"],
				},
			},
		},
	},
	server: {
		port: 3000,
		open: true,
	},
	resolve: {
		alias: {
			"@": "/src",
		},
	},
});
