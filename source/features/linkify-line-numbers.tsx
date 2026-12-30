import './linkify-line-numbers.css';

import type {DelegateEvent} from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import {closestElement} from 'select-dom';

import features from '../feature-manager.js';
import {visitPage} from '../github-helpers/index.js';
import {not} from '../helpers/css-selectors.js';
import {onAnyClick} from '../helpers/on-altered-click.js';

function getLinkToLine(lineNumberCell: HTMLElement): string {
	const {lineNumber} = lineNumberCell.dataset;
	if (!lineNumber) {
		throw new Error('Expected the cell to have the `data-line-number` attribute');
	}

	const fileLink = closestElement(['.Box', '.review-thread-component'], lineNumberCell)
		.querySelector(['a[href*="#L"]', 'a[href*="#diff-"]'])!;

	const hash = fileLink.hash.startsWith('#diff-') ? fileLink.hash + 'R' : '#L';

	return fileLink.pathname + hash + lineNumber;
}

function openLinkToLine(event: DelegateEvent<PointerEvent, HTMLElement>): void {
	visitPage(getLinkToLine(event.delegateTarget), event);
}

// eslint-disable-next-line refined-github/no-template-concatenation -- Template literal type
const lineNumberCellSelector = `td.blob-num${not('.blob-num-hunk', '.empty-cell')}` as const;

function init(signal: AbortSignal): void {
	onAnyClick(lineNumberCellSelector, openLinkToLine, {signal});
}

void features.addCssFeature(import.meta.url);
void features.add(import.meta.url, {
	include: [
		pageDetect.isConversation,
	],
	init,
});

/*

Test URLs:

https://github.com/refined-github/sandbox/pull/81

*/
