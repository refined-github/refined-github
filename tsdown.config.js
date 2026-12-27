/* eslint-disable jsdoc/imports-as-dependencies -- False positive */
import {rmSync} from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import svelte from 'rollup-plugin-svelte';
import webpackStatsPlugin from 'rollup-plugin-webpack-stats';
import {defineConfig} from 'tsdown';

import svelteConfig from './svelte.config.js';

// Clean once on startup. `clean: true` would also delete the CSS files in watch mode on every rebuild, but they're only rebuilt when their own imports change
// TODO: Update after https://github.com/rolldown/tsdown/issues/1079
rmSync('distribution/assets', {recursive: true, force: true});

const noise = new Set([
	'index',
	'dist',
	'src',
	'source',
	'distribution',
	'node_modules',
	'main',
	'esm',
	'cjs',
	'build',
	'built',
]);

const js = [
	'./source/options.tsx',
	'./source/welcome.svelte',
	'./source/graphql.svelte',
	'./source/refined-github.ts',
	'./source/content-script.js', // Entry-point only, not evaluated
	'./source/background.ts',
].map(filepath => [path.parse(filepath).name, filepath]);

const css = [
	'./source/options.tsx',
	'./source/refined-github.ts',
].map(filepath => [path.parse(filepath).name, filepath]);

/** @type {import('tsdown').UserConfig} */
const shared = {
	platform: 'browser',
	format: 'es',
	outDir: 'distribution/assets',
	dts: false,
	hash: false,
	fixedExtension: false,
	deps: {alwaysBundle: [/.*/], onlyBundle: false},
	alias: {react: 'dom-chef'},
	loader: {'.gql': 'text', '.svg': 'text'},
	inputOptions: {
		// Better conditions for Svelte
		resolve: {conditionNames: ['production', 'browser', 'module', 'import', 'default']},
		transform: {jsx: {runtime: 'classic'}},
	},
	outputOptions: {
		entryFileNames(chunkInfo) {
			if (chunkInfo.name.includes('node_modules')) {
				return 'npm/' + chunkInfo.name.split('/').filter(part => !noise.has(part)).join('-') + '.js';
			}

			return chunkInfo.name.replace('build/__snapshots__/', '') + '.js';
		},
	},
	target: false,
	clean: false,
	report: {summary: true}, // Skip the per-file list, there are hundreds of files
};

// Drop the files that the other builds are responsible for
const keep = predicate => ({
	name: 'keep-only',
	generateBundle: {
		order: 'post', // After the CSS plugin
		handler(_, bundle) {
			for (const [fileName, file] of Object.entries(bundle)) {
				if (!predicate(file)) {
					delete bundle[fileName];
				}
			}
		},
	},
});

export default defineConfig([
	{
		...shared,
		entry: Object.fromEntries(js),
		// Excludes the CSS files, which are written by the other configs
		clean: ['distribution/**/*.{js,json,html,png}'],
		unbundle: true,
		root: 'source',
		copy: [
			{from: 'source/manifest.json', to: 'distribution'},
			{from: 'source/*.{html,png,js}', to: 'distribution/assets'},
		],
		plugins: [
			svelte(svelteConfig),
			process.env.RELATIVE_CI_STATS ? webpackStatsPlugin() : undefined,
			keep(file => !file.fileName.endsWith('.css')),
		],
	},
	...css.map(([name, entry]) => ({
		...shared,
		entry,
		clean: [`distribution/assets/${name}.css`],
		css: {
			splitting: false,
			fileName: name + '.css',
		},
		plugins: [
			svelte(svelteConfig),
			{
				name: 'standalone-content-module',
				transform(code, id) {
					// Each feature normally derives its ID from its own module URL.
					if (path.basename(path.dirname(id)) === 'features' && code.includes('import.meta.url')) {
						return code.replaceAll('import.meta.url', JSON.stringify(path.parse(id).name));
					}
				},
				generateBundle(_, bundle) {
					if (name !== 'refined-github') {
						return;
					}

					// Relative imports can lose the dynamic extension URL in Chromium.
					const module = bundle['refined-github-bundled.js'];
					if (!module || module.imports.length > 0 || module.dynamicImports.length > 0) {
						this.error('Expected a standalone Refined GitHub module for Chrome');
					}
				},
			},
			keep(file => file.fileName.endsWith('.css') || file.fileName === 'refined-github-bundled.js'),
		],
		outputOptions: {entryFileNames: '[name]-bundled.js'},
	})),
]);
