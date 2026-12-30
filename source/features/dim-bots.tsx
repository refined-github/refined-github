import './dim-bots.css';

import delegate, {type DelegateEvent} from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import {$$, closestElement, closestElementOptional} from 'select-dom';

import features from '../feature-manager.js';
import {botAttributes, botNames} from '../github-helpers/selectors.js';
import {is} from '../helpers/css-selectors.js';
import {getIdentifiers} from '../helpers/feature-helpers.js';
import preserveScroll from '../helpers/preserve-scroll.js';
import observe from '../helpers/selector-observer.js';

// All co-authored commits are excluded because it's unlikely that any bot co-authors with another bot, but instead they're co-authored with a human. In that case we don't want to dim the commit.
// ^= is needed to match /apps/* URLs
const botLinksCommitSelectorsExceptCopilot = [
	// Co-authored commits are excluded because their avatars are not linked
	'a[data-testid="avatar-icon-link"]' + is(botAttributes),

	// Legacy view, still used by PR commits
	// :only-child excludes co-authored commits
	'a[data-test-selector="commits-avatar-stack-avatar-link"]' + is(botAttributes) + ':only-child',
].map(
	selector => selector + ':not([href*="copilot"])',
);

const dimBots = getIdentifiers(import.meta.url);

const interactiveElementsSelector = 'a, button, input, [tabindex]';

function undimBots(event: DelegateEvent): void {
	const target = event.target as HTMLElement;
	// Only undim when clicking on empty areas
	// The row itself can be focusable (`tabindex`) in the new lists, so it doesn't count
	const interactive = closestElementOptional(interactiveElementsSelector, target);
	if (interactive && interactive !== event.delegateTarget) {
		return;
	}

	const resetScroll = preserveScroll(target);
	for (const bot of $$(dimBots.selector)) {
		bot.classList.add('rgh-interacted');
	}

	resetScroll();
}

function dim(commit: HTMLElement): void {
	closestElement([
		'[data-testid="commit-row-item"]',

		'.Box-row', // Legacy PRs
		'li[class*="listItem"]', // React PRs
	], commit).classList.add(dimBots.class);
}

async function init(signal: AbortSignal): Promise<void> {
	observe(
		[
			...botLinksCommitSelectorsExceptCopilot,
			...botNames.flatMap(bot => [
				`.opened-by [title$="pull requests created by ${bot}"]`,
				`.opened-by [title$="pull requests opened by ${bot}"]`,
			]),
			'.opened-by [href*="author%3Aapp%2F"]', // Search query `is:pr+author:app/*`
			'.labels [href$="label%3Abot"]', // PR tagged with `bot` label

			// React PR lists
			'a[data-testid="author-filter-link"][aria-label$="[bot]"]',
			'a[data-testid="author-filter-link"][href*="author%3Aapp%2F"]',
			...botNames.map(bot => `a[data-testid="author-filter-link"][aria-label$=" ${bot}"]`),
			'button[aria-label="Filter by label bot"]', // PR tagged with `bot` label
		],
		dim,
		{signal},
	);

	// Undim on mouse focus
	delegate(dimBots.selector, 'click', undimBots, {signal});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isCommitList,
		pageDetect.isIssueOrPRList,
	],
	init,
});

/*

Test URLs

- Commits: https://github.com/typed-ember/ember-cli-typescript/commits/master?after=5ff0c078a4274aeccaf83382c0d6b46323f57397+174
- Commits by unmarked bot: https://github.com/rust-lang/rust/commits/main?after=c387f012b14a3d64e0d580b7ebe65e5325bcf822+34&branch=master&qualified_name=refs%2Fheads%2Fmaster
- PRs: https://github.com/OctoLinker/OctoLinker/pulls?q=is%3Apr+is%3Aclosed
- PRs by unmarked bot: https://github.com/spotify/scio/pulls?q=is%3Apr+sort%3Aupdated-desc+is%3Aclosed+steward
- PR Commits: https://togithub.com/pixiebrix/webext-messenger/pull/173/commits
- Global PRs: https://github.com/pulls/search?q=is%3Aopen+is%3Apr+org%3Aapple+archived%3Afalse+draft%3Afalse

*/
