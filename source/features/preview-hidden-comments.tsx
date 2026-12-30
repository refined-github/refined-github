import './preview-hidden-comments.css';

import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$, $optional, closestElement} from 'select-dom';

import features from '../feature-manager.js';
import {upperCaseFirst} from '../github-helpers/index.js';
import observe from '../helpers/selector-observer.js';

function preview(hiddenCommentHeader: HTMLElement): void {
	const details = closestElement('details', hiddenCommentHeader);
	details.classList.add('rgh-preview-hidden-comments'); // Used in CSS

	const comment = $('.comment-body', details);
	const commentText = comment.textContent.trim();
	if (commentText.length === 0) {
		return;
	}

	const commentHeader = hiddenCommentHeader.textContent;
	if (/disruptive|spam/.test(commentHeader)) {
		return;
	}

	// The reason is missing/lost in some cases
	const reason = /duplicate|outdated|off-topic|hidden/.exec(commentHeader)?.[0];
	hiddenCommentHeader.classList.add('css-truncate', 'css-truncate-overflow', 'mr-2');
	hiddenCommentHeader.append(
		<span className="Details-content--open">{hiddenCommentHeader.firstChild}</span>,
		<span className="Details-content--closed">
			{reason && <span className="Label mr-2 tmp-mr-2">{upperCaseFirst(reason)}</span>}
			{commentText.slice(0, 100)}
		</span>,
	);
}

// React doesn't add hidden comments to the DOM, but the initially-loaded ones are in the page's data
function getCommentBody(id: number): string | undefined {
	let body: string | undefined;
	// The script is missing on pages not rendered by React
	JSON.parse($optional('script[data-target="react-app.embeddedData"]')?.textContent ?? 'null', (_, value) => {
		// The JSON contains `null` values
		if (value?.databaseId === id) {
			body ??= value.body;
		}

		return value;
	});
	return body;
}

function previewIssueComment(footer: HTMLElement): void {
	const header = closestElement('[data-testid="comment-header"]', footer);
	if (/disruptive|spam|abuse/.test(footer.textContent)) {
		return;
	}

	// Comments loaded later aren't in the page's data
	const body = getCommentBody(Number(header.id.replace('issuecomment-', '')))?.trim();
	if (body) {
		footer.append(<span className="rgh-hidden-comment-preview color-fg-muted ml-1">— {body.slice(0, 100)}</span>);
	}
}

function init(signal: AbortSignal): void {
	// `.timeline-comment-group` excludes review comments, which are always loaded on click, so it's not possible to preview them
	observe('.timeline-comment-group .minimized-comment .timeline-comment-header-text', preview, {signal});
	observe('.react-issue-comment [class*="containerMinimized"] [class*="FooterContainer"]', previewIssueComment, {
		signal,
	});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.hasComments,
	],
	init,
});

/*
Test URLs
https://github.com/refined-github/sandbox/pull/47
https://github.com/refined-github/refined-github/issues/4008
*/
