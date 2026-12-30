import {is} from '../helpers/css-selectors.js';

// GitHub uses different render strategies depending on the "Command Palette" Feature Preview setting
// Test: https://github.com/refined-github/refined-github
export const loaded = is(
	'.loaded', // Enabled: Catalyst is used
	'[data-render-ssr]', // Disabled: SSR is used
);

// Test: https://github.com/refined-github/refined-github
// Test: https://github.com/refined-github/refined-github/blob/main/readme.md
// Test: https://github.com/refined-github/refined-github/blame/main/readme.md
// Test: https://github.com/refined-github/refined-github/tree/main/source
// Test: https://github.com/refined-github/sandbox/tree/branch/with/slashes
// Test: https://github.com/refined-github/sandbox/commits/branch/with/slashes
// Test: https://github.com/refined-github/sandbox/commits
export const branchSelector = [
	'#ref-picker-repos-header-ref-selector-wide', // `isSingleFile` with sidebar closed
	'#ref-picker-repos-header-ref-selector', // `isSingleFile` with sidebar open; `isRepoRoot`
	// TODO [2027-01-01]: Drop
	'[data-hotkey="w"]',
];

// Test: https://github.com/refined-github/refined-github/issues/10317
export const commentSelector = is(
	loaded + ' .react-issue-body', // Issue description
	'.react-issue-comment', // Issue comment
	'[data-testid="review-thread"] > div', // Review thread comment
	'.js-comment', // PR description or comment
);

// [data-component="IconButton"] includes only React buttons
// :not([id^="task-list-menu"]) excludes task list (Convert to issue/sub-issue, etc) menu buttons
// Test: https://github.com/refined-github/refined-github/issues/10317
export const commentMenuButton = commentSelector
	+ ' button[data-component="IconButton"]:has(> .octicon-kebab-horizontal):not([id^="task-list-menu"])';

// The dropdown menu in the header of PR comments
// Test: https://togithub.com/NixOS/nixpkgs/pull/147010
export const prCommentMenu = '.timeline-comment-actions > details:last-child';

// Used on: PR conversations, gists and discussions
// Test: https://github.com/refined-github/sandbox/pull/10
export const legacyCommentField = 'textarea#new_comment_field';

// Test: https://github.com/typed-ember/ember-cli-typescript/commits/master?after=5ff0c078a4274aeccaf83382c0d6b46323f57397+174
// Test: https://github.com/refined-github/refined-github/pull/6194/commits
export const commitTitleInLists = [
	'[data-testid="commit-row-item"] h4', // `isCommitList`
	'.js-commits-list-item > .js-details-container > p:first-child', // `isCompare`
];

// Test: https://github.com/ivogabe/gulp-typescript/commits/master/?since=2019-08-04&until=2019-11-03
export const botNames = [
	'actions-user',
	'bors',
	'ImgBotApp',
	'renovate-bot',
	'rust-highfive',
	'scala-steward',
	'weblate',
	'apps', // Matches any `/apps/*` URLs
	'github-apps', // GHE apps
] as const;

// Test: https://github.com/notifications
export const botAttributes = botNames.map(bot => `[href^="/${bot}"]`);

// Test: https://github.com/refined-github/sandbox/issues/3
export const actionBar = [
	'fieldset [data-component="ActionBar"]', // React component; `fieldset` avoids #10093
	'action-bar', // Still used in gists, PRs, etc
];

// Test: https://github.com/refined-github/refined-github/pull/271
// Test: https://github.com/refined-github/refined-github/pull/271/files
export const deletedHeadRepository = 'span[title="This repository has been deleted"]';

// Test: https://github.com/refined-github/sandbox/pull/53
export const confirmMergeButton = '[data-testid="mergebox-partial"] [class*="ConfirmMerge"] ~ div button:first-child';

/* NOTE: Must be a hash, not a generic selector */
// Test: https://github.com/refined-github/sandbox/pulls?q=is%3Apr%20%22open-issue-to-latest-comment%22
export const commentBoxHashPr = '#issue-comment-box';
