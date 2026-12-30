import './open-issue-to-latest-comment.css';

import {css} from 'code-tag';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$, closestElement, elementExists} from 'select-dom';

import features from '../feature-manager.js';
import {commentBoxHashPr} from '../github-helpers/selectors.js';
import observe from '../helpers/selector-observer.js';

function getHash(type: 'issue' | 'pr'): string {
	/* NOTE: Must be a hash, not a generic selector */
	return type === 'issue' ? '#react-issue-comment-composer' : commentBoxHashPr;
}

function linkify(item: HTMLElement): void {
	if (item instanceof HTMLAnchorElement) {
		// Only PR lists are already linked
		item.hash = getHash('pr');
	} else {
		// The box hash must be determine by conversation type because (React) issue lists might contain links to PRs too
		const conversationLink = $([
			'a[href*="/issues/"]',
			'a[href*="/pull/"]',
		], closestElement('li', item));
		const url = new URL(conversationLink.href);
		const type = pageDetect.isIssue(url) ? 'issue' : 'pr';
		url.hash = getHash(type);
		// Don't move React's nodes: it reuses them when the display density changes and wouldn't be able to remove them
		item.classList.add('rgh-latest-comment-container'); // Keeps `:has()` off unrelated elements
		if (!elementExists(':scope > .rgh-latest-comment-link', item)) {
			item.append(
				<a href={url.href} className="rgh-latest-comment-link">
					<span className="sr-only">Latest comment</span>
				</a>,
			);
		}
	}
}

function init(signal: AbortSignal): void {
	observe(
		[
			// Issue list:
			'div[data-testid="list-row-comments"]:not(:empty)',
			'ul[aria-label="Drag and drop pinned issues list."] div[class*="commentCountContainer"]',

			// React PR list
			css`li[class*="listItem"] div[class*="metadata"]:has(> svg.octicon-comment)`,

			// Legacy PR list
			// aria-label="1 comment"
			// aria-label="2 comments"
			'.js-issue-row a.Link--muted[aria-label*=" comment"]',
		],
		linkify,
		{signal},
	);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isIssueOrPRList,
	],
	init,
});

/*

Test URLs:

- issues https://github.com/refined-github/sandbox/issues?q=is%3Aissue%20%22open-issue-to-latest-comment%22
- pulls https://github.com/refined-github/sandbox/pulls?q=is%3Apr%20%22open-issue-to-latest-comment%22
- mixed https://github.com/refined-github/sandbox/issues?q=%22open-issue-to-latest-comment%22%202%20comments

Test 0, 1, 2+ comments

*/
