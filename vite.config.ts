import { defineConfig } from 'vite';
import vuePlugin from '@vitejs/plugin-vue';
import { plugin as mdPlugin, Mode } from 'vite-plugin-markdown';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => ({
	base: './',
	css: {
		preprocessorOptions: {
			scss: {
				silenceDeprecations: ['import', 'if-function', 'global-builtin', 'color-functions']
			}
		}
	},
	plugins: [
		vuePlugin(),
		mdPlugin({ mode: [Mode.HTML] }),
		VitePWA({
			registerType: 'prompt',
			injectRegister: null,
			includeAssets: [
				'app.svg',
				'app-180.png',
				'app-512.png',
				'hourglass-icon.svg',
				'xr-logo-with-symbol.svg',
				'XRR-header.webp',
				'XRR-logo.webp',
				'bg/*.png'
			],
			manifest: {
				name: 'XR Player',
				short_name: 'XR Player',
				icons: [{
					src: 'app-512.png',
					sizes: '512x512',
					type: 'image/png'
				}],
				background_color: '#ffffff',
				theme_color: '#ffffff',
				display: 'standalone',
				start_url: './'
			},
			workbox: {
				globPatterns: ['index.html', 'assets/**/*.{js,css,woff2,mp3,png,webp,svg}'],
				globIgnores: ['**/*.map', '**/posthog-*.js'],
				maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
			}
		})
	],
	build: {
		sourcemap: true,
		assetsInlineLimit: 0,
		target: ["es2022", "chrome89", "edge89", "safari15", "firefox89", "opera75"],
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (id.includes('/node_modules/posthog-js/') || id.includes('/node_modules/@posthog/'))
						return 'posthog';
				}
			}
		}
	},
	test: {
		environment: 'happy-dom'
	}
}));
