import delegate, {type DelegateEvent} from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import oneEvent from 'one-event';
import {$optional} from 'select-dom';

import features from '../feature-manager.js';
import {paginationButtonSelector} from '../github-helpers/selectors.js';
import showToast from '../github-helpers/toast.js';
import delay from '../helpers/delay.js';

async function expandHidden(paginationButton: HTMLButtonElement | undefined): Promise<void> {
	let wrapper: Element = paginationButton!.form!.parentElement!;
	const isExpandingMainThread = wrapper.id === 'js-progressive-timeline-item-container';

	while (paginationButton) {
		// eslint-disable-next-line no-await-in-loop
		await oneEvent(paginationButton.form!, 'page:loaded');
		if (isExpandingMainThread) {
			// Pagination forms in the main thread load their content in a nested wrapper
			wrapper = wrapper.lastElementChild!;
		}

		paginationButton = $optional(':scope > ' + paginationButtonSelector, wrapper);

		// Missing if we reached the end
		paginationButton?.click();
	}
}

async function handleAltClick({altKey, delegateTarget}: DelegateEvent<MouseEvent, HTMLButtonElement>): Promise<void> {
	if (!altKey) {
		return;
	}

	await showToast(expandHidden(delegateTarget), {
		message: 'Expanding…',
		doneMessage: 'Expanded',
	});
}

// Issues
async function expandReactTimeline(testId: string): Promise<void> {
	// Limited in case loading keeps failing
	for (let attempt = 0; attempt < 100; attempt++) {
		const button = $optional(`button[data-testid="${testId}"]`);
		if (!button) {
			return;
		}

		if (button.dataset.loading !== 'true') {
			button.click();
		}

		// eslint-disable-next-line no-await-in-loop
		await delay(500);
	}
}

async function handleReactAltClick(
	{altKey, delegateTarget}: DelegateEvent<MouseEvent, HTMLButtonElement>,
): Promise<void> {
	if (altKey) {
		await showToast(expandReactTimeline(delegateTarget.dataset.testid!), {
			message: 'Expanding…',
			doneMessage: 'Expanded',
		});
	}
}

function init(signal: AbortSignal): void {
	delegate(paginationButtonSelector, 'click', handleAltClick, {signal});
	delegate('button[data-testid^="issue-timeline-load-more-load-"]', 'click', handleReactAltClick, {signal});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isConversation,
	],
	init,
});

/*
Test URLs
https://togithub.com/rust-lang/rfcs/pull/2544
https://github.com/refined-github/refined-github/issues/4008
*/
