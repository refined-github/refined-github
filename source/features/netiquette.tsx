import * as pageDetect from 'github-url-detection';
import {closestElementOptional} from 'select-dom';
import {mount} from 'svelte';

import features from '../feature-manager.js';
import observe from '../helpers/selector-observer.js';
import NetiquetteBanner from './netiquette.svelte';

function mountBanner(commentField: HTMLElement): void {
	const reactWrapper = closestElementOptional('[class^="InlineAutocomplete"]', commentField);
	const target = reactWrapper ?? commentField;
	mount(NetiquetteBanner, {
		target,
		anchor: target.firstElementChild!,
		props: {
			legacy: !reactWrapper,
		},
	});
}

function makeFieldKinder(field: HTMLParagraphElement): void {
	if (field.textContent.trim() === 'Add your comment here...') {
		// Regular issue/PR comment field, or single review comments
		// https://github.com/refined-github/refined-github/pull/6991
		field.textContent = 'Add your comment here, be kind';
	} else if (field.textContent.trim() === 'Leave a comment') {
		// Main review comment field
		// https://github.com/refined-github/refined-github/pull/6991/files
		field.textContent = 'Leave a comment, be kind';
	} else {
		throw new Error('Unexpected placeholder text: ' + field.textContent);
	}
}

function makeReactFieldKinder(field: HTMLTextAreaElement): void {
	field.placeholder = 'Add your comment here, be kind';
}

function initKindness(signal: AbortSignal): void {
	observe('p.CommentBox-placeholder', makeFieldKinder, {signal});
	observe(
		[
			'textarea[placeholder="Use Markdown to format your comment"]', // On issues
			'textarea[placeholder="Leave a comment"]', // On single commits
		],
		makeReactFieldKinder,
		{signal},
	);
}

function initBanner(signal: AbortSignal): void {
	observe(
		[
			// PR comment
			'file-attachment[input="fc-new_comment_field"]',

			// PR review comment, conversation tab
			'file-attachment[input^="fc-new_inline_comment_discussion"]',

			// PR Review comment, files tab
			'div[class*="AddCommentEditor"] textarea',

			// Issue comment
			'textarea[aria-labelledby="comment-composer-heading"]',
		],
		mountBanner,
		{signal},
	);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isConversation,
		pageDetect.isPRFiles,
	],
	awaitDomReady: true, // The comment field is at the end
	init: initBanner,
}, {
	include: [
		pageDetect.hasComments,
	],
	awaitDomReady: true, // The comment field is at the end
	init: initKindness,
});

/*

Test URLs

- Old issue: https://togithub.com/facebook/react/issues/227
- Popular issue: https://togithub.com/facebook/react/issues/13991
- Old and popular issue: https://togithub.com/react/react/issues/28313
- Old PR: https://togithub.com/facebook/react/pull/209
- Draft PR: https://togithub.com/react/react/pull/19377
- Draft PR files: https://togithub.com/react/react/pull/19377/files

*/
