/** @type {import('eslint').Rule.RuleModule} */
const cssRequireFuchsiaFallback = {
	meta: {
		type: 'problem',
		schema: [],
		messages: {
			missingColorFallback:
				'Color var() should include `fuchsia` or `cyan` as a fallback. https://github.com/refined-github/refined-github/wiki/Loud-failures',
		},
	},
	create(context) {
		const {sourceCode} = context;
		// Any variable containing "color", except the extension's own `--rgh-*` ones
		const colorVariableRegex = /^--(?!rgh-).*color/i;
		const fallbackColorPatternRegex = /fuchsia|cyan/;

		return {
			Function(node) {
				if (node.name.toLowerCase() !== 'var') {
					return;
				}

				// eslint-disable-next-line unicorn/better-dom-traversing -- False positive
				const variable = node.children[0];
				if (variable?.type !== 'Identifier' || !colorVariableRegex.test(variable.name)) {
					return;
				}

				if (!fallbackColorPatternRegex.test(sourceCode.getText(node).toLowerCase())) {
					context.report({
						node,
						messageId: 'missingColorFallback',
					});
				}
			},
		};
	},
};

export default cssRequireFuchsiaFallback;
