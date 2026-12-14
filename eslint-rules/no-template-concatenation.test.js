/* eslint-disable no-template-curly-in-string -- Code snippets */
import {run} from 'eslint-vitest-rule-tester';

import rule from './no-template-concatenation.js';

run({
	name: 'no-template-concatenation',
	rule,
	valid: [
		'const a = `a${b}c`;',
		'const a = `a${b}c${d}e`;',
		'const a = `plain`;',
		'const a = html`${b}`;',
	],
	invalid: [
		{
			code: 'const a = `a${b}`;',
			errors: 1,
		},
		{
			code: 'const a = `${b}a`;',
			errors: 1,
		},
		{
			code: 'const a = `${b}`;',
			errors: 1,
		},
		{
			code: 'const a = `Checks${nonBreakingSpace}`;',
			errors: 1,
		},
		{
			code: 'const a = `${b}:${c}`;',
			errors: 1,
		},
	],
});
