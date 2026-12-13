import {run} from 'eslint-vitest-rule-tester';

import rule from './no-inline-observe-callback.js';

run({
	name: 'no-inline-observe-callback',
	rule,
	configs: {
		languageOptions: {sourceType: 'module'},
	},
	valid: [
		'observe(selector, handle);',
		// Uses a variable of the enclosing function
		'function f(signal) { observe(selector, element => { signal.aborted; }); }',
		'function f() { const value = 1; observe(selector, function (element) { value; }); }',
		// Resolves a parameter of the enclosing function
		'new Promise(resolve => { observe(selector, element => { resolve(element); }); });',
		// Uses `this` or `arguments` of the enclosing function
		'class A { m() { observe(selector, element => { this.x(element); }); } }',
		'function f() { observe(selector, element => { arguments[0]; }); }',
		// Other calls
		'delegate(selector, element => {});',
	],
	invalid: [
		{
			code: 'observe(selector, element => { element.remove(); });',
			errors: [{messageId: 'noInline'}],
		},
		{
			code: 'observe(selector, function (element) { element.remove(); });',
			errors: [{messageId: 'noInline'}],
		},
		// Only uses module-level variables, so it can move to the top level
		{
			code: 'const className = "a"; function f() { observe(selector, element => { element.classList.add(className); }); }',
			errors: [{messageId: 'noInline'}],
		},
		// `this` inside its own function is fine to move
		{
			code: 'observe(selector, function (element) { const run = () => this; });',
			errors: [{messageId: 'noInline'}],
		},
	],
});
