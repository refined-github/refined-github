/** @type {import('eslint').Rule.RuleModule} */
const noTemplateConcatenation = {
	meta: {
		type: 'suggestion',
		schema: [],
		messages: {
			concatenation: 'Avoid template literals that only concatenate. Use `+`.',
		},
	},

	create(context) {
		return {
			TemplateLiteral(node) {
				if (node.parent.type === 'TaggedTemplateExpression' || node.expressions.length === 0) {
					return;
				}

				// Every `${}` needs text on both sides
				if (node.quasis.some(quasi => quasi.value.raw === '')) {
					context.report({node, messageId: 'concatenation'});
				}
			},
		};
	},
};

export default noTemplateConcatenation;
