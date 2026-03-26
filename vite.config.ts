import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		include: ["src/**/*.test.ts"],
		exclude: [...configDefaults.exclude],
		coverage: {
			provider: "v8",
			reporter: ["text", "lcov"],
			include: ["src/**/*.ts"],
			exclude: ["src/**/*.test.ts", "src/scenes/**", "src/main.ts", "src/game.config.ts"],
			thresholds: {
				lines: 80,
				functions: 80,
				branches: 70,
			},
		},
		alias: {
			"@/": new URL("./src/", import.meta.url).pathname,
		},
	},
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
