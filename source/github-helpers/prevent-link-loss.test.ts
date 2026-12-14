import {assert, test} from 'vitest';

import {
	discussionUrlRegex,
	prCommitUrlRegex,
	prCompareUrlRegex,
	preventDiscussionLinkLoss,
	preventPrCommitLinkLoss,
	preventPrCompareLinkLoss,
} from './prevent-link-loss.js';

function replacePrCommitLink(string: string): string {
	return string.replace(prCommitUrlRegex, preventPrCommitLinkLoss);
}

function replacePrCompareLink(string: string): string {
	return string.replace(prCompareUrlRegex, preventPrCompareLinkLoss);
}

function replaceDiscussionLink(string: string): string {
	return string.replace(discussionUrlRegex, preventDiscussionLinkLoss);
}

test('preventPrCommitLinkLoss', () => {
	// Reset location to a non-PR page for most tests
	location.assign('https://github.com/refined-github/refined-github');

	assert.equal(replacePrCommitLink('https://www.google.com/'), 'https://www.google.com/');
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/refined-github/commit/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
		),
		'https://github.com/refined-github/refined-github/commit/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
		'It should not affect non PR commit URLs',
	);
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
		),
		'[`cb44a4e` (#3)](https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
	);
	assert.equal(
		replacePrCommitLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb some random string',
		),
		'lorem ipsum dolor [`cb44a4e` (#3)](https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb) some random string',
	);
	assert.equal(
		replacePrCommitLink(
			replacePrCommitLink(
				'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/44/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb some random string',
			),
		),
		'lorem ipsum dolor [`cb44a4e` (#44)](https://github.com/refined-github/refined-github/pull/44/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb) some random string',
		'It should not apply it twice',
	);
	assert.equal(
		replacePrCommitLink(
			'I like [turtles](https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		),
		'I like [turtles](https://github.com/refined-github/refined-github/pull/3/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		'It should ignore Markdown links',
	);
	assert.equal(
		replacePrCommitLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5#diff-932095cc3c0dff00495b4c392d78f0afR60 some random string',
		),
		'lorem ipsum dolor [`1da152b` (#3205)](https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5#diff-932095cc3c0dff00495b4c392d78f0afR60) some random string',
		'It should include line-permalink hashes',
	);
	assert.equal(
		replacePrCommitLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/3205/commits/b0ac07948f9d30a760bda25a7106011441abfd5d#r438059292 some random string',
		),
		'lorem ipsum dolor [`b0ac079` (#3205)](https://github.com/refined-github/refined-github/pull/3205/commits/b0ac07948f9d30a760bda25a7106011441abfd5d#r438059292) some random string',
		'It should include any hashes',
	);
	assert.equal(
		replacePrCommitLink(
			replacePrCommitLink(
				'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5#diff-932095cc3c0dff00495b4c392d78f0afR60 some random string',
			),
		),
		'lorem ipsum dolor [`1da152b` (#3205)](https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5#diff-932095cc3c0dff00495b4c392d78f0afR60) some random string',
		'It should not apply it twice even with hashes',
	);
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/shorten-repo-url/pull/33/commits/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658',
		),
		'[refined-github/shorten-repo-url@`3d8d1cc` (#33)](https://github.com/refined-github/shorten-repo-url/pull/33/commits/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658)',
	);
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
		),
		'[refined-github/shorten-repo-url@`3d8d1cc..cb44a4e` (#33)](https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		'It should handle two-dot diff (range) links',
	);
	assert.equal(
		replacePrCommitLink(
			replacePrCommitLink(
				'https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
			),
		),
		'[refined-github/shorten-repo-url@`3d8d1cc..cb44a4e` (#33)](https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		'It should not apply diff (range) links twice',
	);
	assert.equal(
		replacePrCommitLink(
			'I like [turtles](https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		),
		'I like [turtles](https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		'It should ignore Markdown diff (range) links',
	);
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..HEAD',
		),
		'[refined-github/shorten-repo-url@`3d8d1cc..HEAD` (#33)](https://github.com/refined-github/shorten-repo-url/pull/33/changes/3d8d1cc8d784c7d92788a8a21e2c30cf87be3658..HEAD)',
		'It should handle diff (range) links to HEAD',
	);

	// Test "this PR" behavior when on same PR
	location.assign('https://github.com/refined-github/refined-github/pull/3205');
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5',
		),
		'[`1da152b` (this PR)](https://github.com/refined-github/refined-github/pull/3205/commits/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5)',
		'It should use "this PR" when on the same PR',
	);
	assert.equal(
		replacePrCommitLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/pull/3205/commits/b0ac07948f9d30a760bda25a7106011441abfd5d#r438059292 some random string',
		),
		'lorem ipsum dolor [`b0ac079` (this PR)](https://github.com/refined-github/refined-github/pull/3205/commits/b0ac07948f9d30a760bda25a7106011441abfd5d#r438059292) some random string',
		'It should use "this PR" when on the same PR with hash',
	);
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/refined-github/pull/3205/changes/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5..b0ac07948f9d30a760bda25a7106011441abfd5d',
		),
		'[`1da152b..b0ac079` (this PR)](https://github.com/refined-github/refined-github/pull/3205/changes/1da152b3f8c51dd72d8ae6ad9cc96e0c2d8716f5..b0ac07948f9d30a760bda25a7106011441abfd5d)',
		'It should use "this PR" for diff (range) links on the same PR',
	);

	// When on PR 3205, a link to PR 44 should still show #44
	assert.equal(
		replacePrCommitLink(
			'https://github.com/refined-github/refined-github/pull/44/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb',
		),
		'[`cb44a4e` (#44)](https://github.com/refined-github/refined-github/pull/44/commits/cb44a4eb8cd5c66def3dc26dca0f386645fa29bb)',
		'It should still use PR number when link is to a different PR',
	);

	// Reset location for other tests
	location.assign('https://github.com/refined-github/refined-github');
});

test('preventPrCompareLinkLoss', () => {
	assert.equal(
		replacePrCompareLink('https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0'),
		'https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0',
		'It should not affect compare URLs without a diff hash',
	);
	assert.equal(
		replacePrCompareLink(
			'https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191',
		),
		'[sindresorhus/got@`v11.5.2...v11.6.0`#diff-6be2971b2b](https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191)',
	);
	assert.equal(
		replacePrCompareLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/compare/26.5.24...26.6.1#diff-31bc308e7c7d86220613f3cbc05182706b71911a5d654362c32ea919622764d2L14-L15 some random string',
		),
		'lorem ipsum dolor [`26.5.24...26.6.1`#diff-31bc308e7c](https://github.com/refined-github/refined-github/compare/26.5.24...26.6.1#diff-31bc308e7c7d86220613f3cbc05182706b71911a5d654362c32ea919622764d2L14-L15) some random string',
	);
	assert.equal(
		replacePrCompareLink(
			'lorem ipsum dolor https://github.com/refined-github/refined-github/compare/main...incremental-tag-changelog-link#diff-5b3cf6bcc7c5b1373313553dc6f93a5eR7-R9 some random string',
		),
		'lorem ipsum dolor [`main...incremental-tag-changelog-link`#diff-5b3cf6bcc7](https://github.com/refined-github/refined-github/compare/main...incremental-tag-changelog-link#diff-5b3cf6bcc7c5b1373313553dc6f93a5eR7-R9) some random string',
	);
	assert.equal(
		replacePrCompareLink(
			replacePrCompareLink(
				'lorem ipsum dolor https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191 some random string',
			),
		),
		'lorem ipsum dolor [sindresorhus/got@`v11.5.2...v11.6.0`#diff-6be2971b2b](https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191) some random string',
		'It should not apply it twice',
	);
	assert.equal(
		replacePrCompareLink(
			'I like [turtles](https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191)',
		),
		'I like [turtles](https://github.com/sindresorhus/got/compare/v11.5.2...v11.6.0#diff-6be2971b2bb8dbf48d15ff680dd898b0R191)',
		'It should ignore Markdown links',
	);
});

test('preventDiscussionLinkLoss', () => {
	assert.equal(
		replaceDiscussionLink('https://github.com/eslint/eslint/discussions/15898'),
		'https://github.com/eslint/eslint/discussions/15898',
		'It should not affect discussion URLs without a query parameter', // It's what causes the bug
	);
	assert.equal(
		replaceDiscussionLink('https://github.com/eslint/eslint/discussions/15898#discussion-4086661'),
		'https://github.com/eslint/eslint/discussions/15898#discussion-4086661',
		'It should not affect discussion comment URLs without a query parameter', // It's what causes the bug
	);
	assert.equal(
		replaceDiscussionLink('https://github.com/eslint/eslint/discussions/15898?sort=top#discussion-4086661'),
		'[eslint/eslint#15898 (comment)](https://github.com/eslint/eslint/discussions/15898?sort=top#discussion-4086661)',
	);
	assert.equal(
		replaceDiscussionLink('https://github.com/eslint/eslint/discussions/15898?sort=top#issue-comment-box'),
		'[eslint/eslint#15898 (comment)](https://github.com/eslint/eslint/discussions/15898?sort=top#issue-comment-box)',
		'It should work on any hash',
	);
	assert.equal(
		replaceDiscussionLink(
			'https://github.com/eslint/eslint/discussions/15898?sort=top\nhttps://github.com/eslint/eslint/discussions/15898#discussioncomment-646707',
		),
		'[eslint/eslint#15898](https://github.com/eslint/eslint/discussions/15898?sort=top)\nhttps://github.com/eslint/eslint/discussions/15898#discussioncomment-646707',
		'It should work separately on links.',
	);
	assert.equal(
		replaceDiscussionLink(
			'lorem ipsum dolor https://github.com/eslint/eslint/discussions/15898?sort=top some random string',
		),
		'lorem ipsum dolor [eslint/eslint#15898](https://github.com/eslint/eslint/discussions/15898?sort=top) some random string',
	);
	assert.equal(
		replaceDiscussionLink(
			replaceDiscussionLink(
				'lorem ipsum dolor https://github.com/eslint/eslint/discussions/15898?sort=top#discussion-4086661 some random string',
			),
		),
		'lorem ipsum dolor [eslint/eslint#15898 (comment)](https://github.com/eslint/eslint/discussions/15898?sort=top#discussion-4086661) some random string',
		'It should not apply it twice',
	);
	assert.equal(
		replaceDiscussionLink('I like [turtles](https://github.com/eslint/eslint/discussions/15898#discussion-4086661)'),
		'I like [turtles](https://github.com/eslint/eslint/discussions/15898#discussion-4086661)',
		'It should ignore Markdown links',
	);
	assert.equal(
		replaceDiscussionLink(
			'https://github.com/streetcomplete/StreetComplete/discussions/15898?sort=top#discussioncomment-646707',
		),
		'[streetcomplete/StreetComplete#15898 (comment)](https://github.com/streetcomplete/StreetComplete/discussions/15898?sort=top#discussioncomment-646707)',
	);
});
