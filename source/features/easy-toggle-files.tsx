import {css} from 'code-tag';
import delegate, {type DelegateEvent} from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import {$} from 'select-dom';

import features from '../feature-manager.js';
import {has} from '../helpers/css-selectors.js';
import {wasInteractiveElementClicked} from './easy-toggle-commit-messages.js';

function toggleFile(event: DelegateEvent<MouseEvent>): void {
	if (wasInteractiveElementClicked(event)) {
		return;
	}

	const headerBar = event.delegateTarget;
	$(
		'button' + has(
			'> .octicon-chevron-down',
			'> .octicon-chevron-right',
		),
		headerBar,
	)
		.dispatchEvent(new MouseEvent('click', {bubbles: true, altKey: event.altKey}));
}

function toggleCodeSearchFile(event: DelegateEvent<MouseEvent>): void {
	const elementClicked = event.target as HTMLElement;
	const headerBar = event.delegateTarget;
	const toggle = $(':scope > button', headerBar);

	// The clicked element is either the bar itself or one of its children excluding the button
	if (elementClicked === headerBar || (elementClicked !== toggle && elementClicked.parentElement === headerBar)) {
		toggle.dispatchEvent(new MouseEvent('click', {bubbles: true, altKey: event.altKey}));
	}
}

function init(signal: AbortSignal): void {
	delegate(
		[
			'.file-header',
			// React
			'[class*="diffHeaderWrapper"]',
		],
		'click',
		toggleFile,
		{signal},
	);
}

function initSearchPage(signal: AbortSignal): void {
	delegate(
		css`
			div:has(
				> [aria-label^="Collapse "],
				> [aria-label^="Expand "]
			)
	`,
		'click',
		toggleCodeSearchFile,
		{signal},
	);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.hasFiles,
		pageDetect.isGistRevision,
	],
	init,
}, {
	include: [
		pageDetect.isGlobalSearchResults,
	],
	init: initSearchPage,
});

/*

## Test URLs

- Pull Request: https://github.com/refined-github/refined-github/pull/7036/files
- Code Search: https://github.com/search?q=repo%3Arefined-github%2Frefined-github%20easy&type=code

*/
