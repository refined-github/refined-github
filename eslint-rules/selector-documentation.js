/** @type {import('eslint').Rule.RuleModule} */
const selectorDocumentation = {
	meta: {
		type: 'suggestion',
		schema: [],
		messages: {
			missingTest: 'Each exported selector needs a `// Test: <URL where the element can be seen>` comment.',
		},
	},
	create(context) {
		return {
			ExportNamedDeclaration(node) {
				if (node.declaration?.type !== 'VariableDeclaration') {
					return;
				}

				const hasTest = context.sourceCode.getCommentsBefore(node)
					.some(comment => /^\s*test: https:\/\//i.test(comment.value));
				if (!hasTest) {
					context.report({node, messageId: 'missingTest'});
				}
			},
		};
	},
};

export default selectorDocumentation;
