import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
	build: {
		target: 'es2022',
		// poster export logic allocates very large canvases at runtime;
		// keep the bundle itself lean and let that happen in the browser, not here
		chunkSizeWarningLimit: 800,
		rollupOptions: {
			input: {
				main: resolve(__dirname, 'index.html'),
				render: resolve(__dirname, 'render.html'),
			},
		},
	},
	server: {
		port: 5173,
	},
});
