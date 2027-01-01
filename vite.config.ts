import {defineConfig} from 'vitest/config';

export default defineConfig({
	optimizeDeps: {
		entries: ['source/**/*.test.ts'], // Don't scan the HTML files, they reference built files
	},
	test: {
		environment: 'happy-dom',
		pool: 'vmThreads', // https://vitest.dev/guide/improving-performance#test-environments
		environmentOptions: {
			// eslint-disable-next-line @typescript-eslint/naming-convention -- Vitest option name
			happyDOM: {
				url: 'https://github.com',
			},
		},
	},
});
