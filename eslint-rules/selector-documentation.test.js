import {run} from 'eslint-vitest-rule-tester';

import rule from './selector-documentation.js';

run({
	name: 'selector-documentation',
	rule,
	valid: [
		"// Test: https://github.com/refined-github/sandbox/pull/1\nexport const selector = 'a';",
		"// Description\n// Test: https://github.com/refined-github/sandbox/pull/1\n\n// Note\nexport const selector = 'a';",
		"const local = 'a';",
	],
	invalid: [
		{
			code: "export const selector = 'a';",
			errors: [{messageId: 'missingTest'}],
		},
		{
			code: "// Test: https://github.com\nexport const first = 'a';\nexport const second = 'b';",
			errors: [{messageId: 'missingTest'}],
		},
	],
});
