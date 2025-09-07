import {defineConfig} from "vite"

export default defineConfig({
	root: './',
	publicDir: false,
	build: {
		outDir: './dist',
		rollupOptions: {
			input: './public/index.html'
		}
	},
	server: {
		open: '/public/'
	},
	plugins: []
})