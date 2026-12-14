/** @type {import('eslint').Rule.RuleModule} */
const noTemplateConcatenation = {
	meta: {
		type: 'suggestion',
		schema: [],
		messages: {
			concatenation:
				'Avoid template literals that only concatenate one value. Use `+` or `String()`, or add text on both sides.',
		},
	},

	create: context => ({
		TemplateLiteral(node) {
			if (node.parent.type === 'TaggedTemplateExpression' || node.expressions.length !== 1) {
				return;
			}

			const [before, after] = node.quasis;
			if (before.value.raw === '' || after.value.raw === '') {
				context.report({node, messageId: 'concatenation'});
			}
		},
	}),
};

export default noTemplateConcatenation;
