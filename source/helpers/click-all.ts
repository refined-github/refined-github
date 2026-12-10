import type {DelegateEvent} from 'delegate-it';
import memoize from 'memoize';
import {$$optional} from 'select-dom';

import preserveScroll from './preserve-scroll.js';

type EventHandler = (event: DelegateEvent<MouseEvent, HTMLElement>) => void;

function clickAllExcept(elementsToClick: string, except: HTMLElement): void {
	// Zero matches is valid: e.g. alt-clicking the only item left in the target state
	for (const item of $$optional(elementsToClick)) {
		if (item !== except) {
			item.click();
		}
	}
}

export default memoize((selector: string | ((clickedItem: HTMLElement) => string)): EventHandler => event => {
	if (!(event.altKey && event.isTrusted)) {
		return;
	}

	const clickedItem = event.delegateTarget;

	// `parentElement` is the anchor because `clickedItem` might be hidden/replaced after the click
	const resetScroll = preserveScroll(clickedItem.parentElement!);
	clickAllExcept(typeof selector === 'string' ? selector : selector(clickedItem), clickedItem);
	resetScroll();
});
