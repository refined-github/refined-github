/* eslint-disable byo/no-inline-functions -- Covered by memoization */

import delegate from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import {closestElement, elementExists} from 'select-dom';

import features from '../feature-manager.js';
import clickAll from '../helpers/click-all.js';
import {has, is} from '../helpers/css-selectors.js';

function minimizedCommentsSelector(clickedItem: HTMLElement): string {
	const open = (clickedItem.parentElement as HTMLDetailsElement).open ? '[open]' : ':not([open])';
	return `.minimized-comment > details${open} > summary`;
}

// Issue comments
const reactMinimizedToggle = '.react-issue-comment button[data-telemetry-action^="comments.comment."]';

function reactMinimizedSelector(clickedItem: HTMLElement): string {
	const icon = elementExists('.octicon-unfold', clickedItem) ? 'unfold' : 'fold';
	return `${reactMinimizedToggle}:has(.octicon-${icon})`;
}

const reactSummarySelector = is(
	'[data-testid="issue-body-viewer"]',
	'.react-issue-comment',
) + ' .markdown-body details > summary';

function reactMarkdownSelector(clickedItem: HTMLElement): string {
	const {testid} =
		closestElement(['[data-testid="issue-body-viewer"]', '[data-testid^="comment-viewer-outer-box-"]'], clickedItem)
			.dataset;
	return `[data-testid="${testid!}"] .markdown-body details > summary`;
}

const diffsSelector = '.js-file .js-diff-load';

function resolvedCommentsSelector(clickedItem: HTMLElement): string {
	return `.js-resolvable-thread-toggler[aria-expanded="${clickedItem.getAttribute('aria-expanded')!}"]:not(.d-none)`;
}

function resolveConversationsSelector(clickedItem: HTMLElement): string {
	const isResolving = clickedItem.textContent.includes('Resolve');
	return `form[action$="/${isResolving ? 'resolve' : 'unresolve'}"] button[type="submit"]`;
}

const expandSelector = '.js-file .js-expand-full';

const collapseSelector = '.js-file .js-collapse-diff';

const commitMessageSelector = 'button[data-testid="commit-row-show-description-button"]';

const buttonAddSuggestionToBatchSelector = is(
	'.js-apply-changes button[data-variant="primary"]',
	'.js-batched-suggested-changes-add',
);

function markdownCommentSelector(clickedItem: HTMLElement): string {
	const {id} = closestElement('.TimelineItem-body[id]', clickedItem);
	return `#${id} .markdown-body details > summary`;
}

function init(signal: AbortSignal): void {
	// Collapsed comments in PR conversations and files
	delegate('.minimized-comment details summary', 'click', clickAll(minimizedCommentsSelector), {signal});

	// Collapsed comments in issues. `capture` to read the icon before React replaces it
	delegate(reactMinimizedToggle + has('.octicon-unfold', '.octicon-fold'), 'click', clickAll(reactMinimizedSelector), {
		signal,
		capture: true,
	});

	// <details> elements in issue Markdown content
	delegate(reactSummarySelector, 'click', clickAll(reactMarkdownSelector), {signal});

	// "Load diff" buttons in PR files
	delegate(diffsSelector, 'click', clickAll(diffsSelector), {signal});

	// Review comments in PR
	delegate('.js-file .js-resolvable-thread-toggler', 'click', clickAll(resolvedCommentsSelector), {signal});

	// "Resolve conversation" / "Unresolve conversation" buttons in PR conversations
	delegate(
		'.js-resolvable-timeline-thread-form button[type="submit"]',
		'click',
		clickAll(resolveConversationsSelector),
		{signal},
	);

	// "Expand all" and "Collapse expanded lines" buttons in commit files
	delegate(expandSelector, 'click', clickAll(expandSelector), {signal});
	delegate(collapseSelector, 'click', clickAll(collapseSelector), {signal});

	// Commit message buttons in commit lists and PR conversations
	delegate(commitMessageSelector, 'click', clickAll(commitMessageSelector), {signal});

	// <details> elements in issue/PR comment Markdown content
	delegate('.TimelineItem-body[id] .markdown-body details > summary', 'click', clickAll(markdownCommentSelector), {
		signal,
	});

	// "Add suggestion to batch" buttons in PR files
	delegate(buttonAddSuggestionToBatchSelector, 'click', clickAll(buttonAddSuggestionToBatchSelector), {
		signal,
		capture: true,
	});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isConversation,
		pageDetect.hasFiles,
		pageDetect.isCommitList,
		pageDetect.isPRFiles,
	],
	init,
});

/*

Test URLs:

Collapsed comments:
- PR conversations: https://github.com/refined-github/refined-github/pull/1694
- PR files: https://github.com/refined-github/refined-github/pull/1896/files
- Issue conversations: https://github.com/refined-github/refined-github/issues/4008

Load diff in PR files: https://togithub.com/parcel-bundler/parcel/pull/2967/files
Expand all in PR files: https://github.com/refined-github/refined-github/pull/4585/files

Commit messages:
- isPRConversation: https://github.com/refined-github/refined-github/pull//5324
- isCommitList: https://github.com/torvalds/linux/commits/master

<details> elements:
- Issue: https://togithub.com/yakov116/TestR/issues/34
- PR description: https://togithub.com/OpenLightingProject/open-fixture-library/pull/2455
- PR comment: https://togithub.com/OpenLightingProject/open-fixture-library/pull/2453#issuecomment-1055672394

Add suggestion to batch: https://github.com/refined-github/sandbox/pull/121/changes

Resolve conversation in PR: https://github.com/refined-github/yolo/pull/8
*/
