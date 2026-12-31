import eslintConfigXo, {jsFilesGlob, tsFilesGlob} from 'eslint-config-xo';
import byoPlugin from 'eslint-plugin-byo';
import sveltePlugin from 'eslint-plugin-svelte';
import {defineConfig, globalIgnores} from 'eslint/config';
import globals from 'globals';
import selectDom from 'select-dom/eslint-plugin';

import refinedGithubPlugin from './eslint-rules/index.js';
import restrictedSyntax from './eslint-rules/restricted-syntax.js';

const nameReplacements = {
	replacements: {
		utils: false,
		props: false,
		ref: false,
		nav: false,
		repo: false,
	},
};

export default defineConfig([
	globalIgnores(['safari', 'package-lock.json', 'build/__snapshots__']),
	...eslintConfigXo({
		browser: true,
		gitignore: import.meta.url,
		prettier: 'compat',
	}),
	{
		plugins: {
			byo: byoPlugin,
			'refined-github': refinedGithubPlugin,
			'select-dom': selectDom,
		},
		languageOptions: {
			globals: {
				...globals.webextensions,
			},
		},
	},
	{
		rules: {
			'markdown/no-empty-links': 'off', // We use hidden links for documentation
			'unicorn/no-empty-link-text': 'off', // We use hidden links for documentation
		},
	},
	{
		files: [tsFilesGlob, jsFilesGlob, '**/*.svelte'],
		rules: {
			...restrictedSyntax,
			...selectDom.configs.recommended.rules,
			'select-dom/prefer': ['error', {
				allowReadabilityExceptions: true,
			}],
			'no-alert': 'off',
			'no-console': 'off',
			'no-warning-comments': 'off', // Noise
			'require-unicode-regexp': 'off', // Don't care
			'regexp/no-useless-character-class': 'off', // Ugly
			'regexp/no-super-linear-move': 'off', // It is what is is
			'unicorn/consistent-boolean-name': 'off', // Impractical
			'unicorn/dom-node-dataset': 'off',
			'unicorn/max-nested-calls': 'off', // 3 is too low, can't be bothered rn
			'unicorn/no-break-in-nested-loop': 'off', // Don't care
			'unicorn/no-nested-ternary': 'off', // Indentation already helps
			'unicorn/no-this-outside-of-class': 'off', // Simpler than alternatives
			'unicorn/no-unsafe-string-replacement': 'off', // Not a real issue
			'unicorn/prefer-combined-guards': 'off', // Unreadable
			'unicorn/prefer-dom-node-html-methods': 'off', // TODO: 2027
			'unicorn/prefer-iterator-to-array': 'off', // TODO: 2027
			'unicorn/prefer-ternary': 'off', // Not always better
			'unicorn/single-line-block-comment-style': ['error', 'single-line'],

			'unicorn/custom-error-definition': 'error',
			'unicorn/no-barrel-files': 'error',
			'unicorn/no-manually-wrapped-comments': 'error',
			'unicorn/no-two-element-array-literal-loop': 'error',
			'unicorn/no-unnecessary-default-arguments': 'error',
			'unicorn/no-unnecessary-global-this': 'error',
			'unicorn/prefer-uint8array-base64': 'error',
			'unicorn/template-indent': 'error',

			// Customized
			'@eslint-community/eslint-comments/require-description': ['error', {ignore: ['eslint-enable']}],
			'@stylistic/max-len': ['error', {code: 1000}],
			'unicorn/switch-case-braces': ['error', 'avoid'],
			'unicorn/prefer-query-selector': ['error', {allowWithVariables: true}],
			'unicorn/prefer-short-arrow-method': ['error', 'consistent-as-needed'],
			'unicorn/name-replacements': ['error', nameReplacements],

			// Import-x rules customization
			'import-x/prefer-default-export': 'error',

			'import-x/order': [
				'error',
				{
					groups: [['builtin', 'external'], ['parent', 'sibling', 'index']],
					warnOnUnassignedImports: 'top',
				},
			],
		},
	},
	{
		files: ['**/*.ts', '**/*.tsx'],
		rules: {
			'@stylistic/jsx-self-closing-comp': 'error',
			'@typescript-eslint/no-invalid-void-type': 'error',
			'@typescript-eslint/no-redundant-type-constituents': 'error',
			'@typescript-eslint/no-use-before-define': 'error',
			'refined-github/avoid-backlinks': 'error',
			'refined-github/prefer-selector-helper': 'error',
			'refined-github/no-template-concatenation': 'error',

			'@typescript-eslint/no-deprecated': 'off', // Reports on JSX type, can never enable
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-type-assertion': 'off',
			'@typescript-eslint/strict-void-return': 'off', // No like
			'@typescript-eslint/strict-boolean-expressions': 'off', // Unnecessarily noisy
			'@typescript-eslint/explicit-function-return-type': [
				'error',
				{
					// Too late to do this manually
					allowExpressions: true,
				},
			],
		},
	},
	{
		files: [tsFilesGlob],
		languageOptions: {
			parserOptions: {
				// eslint-disable-next-line camelcase -- Upstream name
				projectService: {EXPERIMENTAL_backend: 'tsgo'},
			},
		},
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		extends: [sveltePlugin.configs['flat/recommended']],
		languageOptions: {
			parserOptions: {
				parser: '@typescript-eslint/parser',
			},
		},
		rules: {
			'no-restricted-imports': ['error', {
				paths: [{name: 'clsx', message: 'Use Svelte’s `class={[…]}` instead'}],
			}],
		},
	},
	{
		files: ['**/*.test.ts'],
		rules: {
			'byo/prefer-visit-page': 'off', // Tests use it to set the URL
		},
	},
	{
		files: ['source/features/**/*.tsx'],
		rules: {
			'refined-github/no-inline-observe-callback': 'error',
			'refined-github/no-optional-chaining': 'error',
			'refined-github/consistent-feature-add': 'error',
			'unicorn/no-top-level-side-effects': 'off', // Incompatible with the features that export helpers
			'import-x/prefer-default-export': 'off', // Incompatible with the features that export helpers
		},
	},
	{
		files: ['**/*.css'],
		language: 'css/css',
		rules: {
			'css/no-important': 'off', // Intentionally used to override GitHub styles
			'css/use-baseline': 'off', // We support the latest browsers only
			'css/prefer-logical-properties': 'error',
			'cssicorn/consistent-property-order': 'error',
			'unicorn/single-line-block-comment-style': ['error', 'single-line'],
			'unicorn/no-adjacent-block-comments': 'off', // Less readable for our CSS style
			'unicorn/name-replacements': ['error', {...nameReplacements, checkVariables: false}], // Class names come from GitHub, only check filenames
			'css/no-invalid-properties': ['error', {
				allowUnknownVariables: true,
			}],
			'refined-github/css-require-fuchsia-fallback': 'error',
			'refined-github/css-no-useless-function': 'error',
			'refined-github/avoid-backlinks': 'error',
			'cssicorn/no-nesting-with-mixed-specificity': 'off', // TODO: Maybe later
		},
	},
	{
		// TODO: Drop after https://github.com/sindresorhus/eslint-plugin-unicorn/issues/4092
		files: ['.github/ISSUE_TEMPLATE/*.md'],
		rules: {
			'unicorn/filename-case': 'off', // Consistent with the other templates
		},
	},
]);
