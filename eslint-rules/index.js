import avoidBacklinks from './avoid-backlinks.js';
import consistentFeatureAdd from './consistent-feature-add.js';
import cssDocumentation from './css-documentation.js';
import noUselessFunction from './css-no-useless-function.js';
import requireFuchsiaFallback from './css-require-fuchsia-fallback.js';
import sortCompoundSelector from './css-sort-compound-selector.js';
import noInlineObserveCallback from './no-inline-observe-callback.js';
import noOptionalChaining from './no-optional-chaining.js';
import noTemplateConcatenation from './no-template-concatenation.js';
import preferSelectorHelper from './prefer-selector-helper.js';
import selectorDocumentation from './selector-documentation.js';

const refinedGithubPlugin = {
	rules: {
		'no-inline-observe-callback': noInlineObserveCallback,
		'no-optional-chaining': noOptionalChaining,
		'no-template-concatenation': noTemplateConcatenation,
		'consistent-feature-add': consistentFeatureAdd,
		'css-documentation': cssDocumentation,
		'css-require-fuchsia-fallback': requireFuchsiaFallback,
		'css-sort-compound-selector': sortCompoundSelector,
		'css-no-useless-function': noUselessFunction,
		'avoid-backlinks': avoidBacklinks,
		'prefer-selector-helper': preferSelectorHelper,
		'selector-documentation': selectorDocumentation,
	},
};

export default refinedGithubPlugin;
