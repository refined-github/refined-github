const movableScopes = new Set(['global', 'module']);
// Where `this` stops referring to an enclosing function
const thisBoundaries = new Set(['FunctionDeclaration', 'FunctionExpression', 'PropertyDefinition', 'StaticBlock']);

/** @type {import('eslint').Rule.RuleModule} */
const noInlineObserveCallback = {
	meta: {
		type: 'suggestion',
		schema: [],
		messages: {
			noInline: 'Pass a callback reference, not an inline function.',
		},
	},
	create(context) {
		const {sourceCode} = context;
		// Arrow functions that use the `this` of an enclosing function
		const capturingThis = new Set();
		const callbacks = [];

		return {
			ThisExpression(node) {
				for (const ancestor of sourceCode.getAncestors(node).toReversed()) {
					if (thisBoundaries.has(ancestor.type)) {
						break;
					}

					if (ancestor.type === 'ArrowFunctionExpression') {
						capturingThis.add(ancestor);
					}
				}
			},
			'CallExpression[callee.name="observe"] > :matches(ArrowFunctionExpression, FunctionExpression)'(node) {
				callbacks.push(node);
			},
			'Program:exit'() {
				for (const node of callbacks) {
					// References that resolve outside the callback, including `arguments` of an enclosing function and outer type parameters
					const dependsOnOuterScope = sourceCode.getScope(node).through.some(
						reference => reference.resolved && !movableScopes.has(reference.resolved.scope.type),
					);

					if (!dependsOnOuterScope && !capturingThis.has(node)) {
						context.report({node, messageId: 'noInline'});
					}
				}
			},
		};
	},
};

export default noInlineObserveCallback;
