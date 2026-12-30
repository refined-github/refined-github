import delegate, {type DelegateEvent} from 'delegate-it';
import * as pageDetect from 'github-url-detection';
import {$, $$optional} from 'select-dom';

import features from '../feature-manager.js';
import {codeElementsSelector, linkifiedUrlClass, linkifyIssues, linkifyUrls} from '../github-helpers/dom-formatters.js';
import {getRepo} from '../github-helpers/index.js';
import observe from '../helpers/selector-observer.js';

function linkifyContent(wrapper: HTMLElement): void {
	// Mark code block as touched to avoid `shorten-links` from acting on these new links in code
	wrapper.classList.add(linkifiedUrlClass);

	linkifyUrls(wrapper);

	const currentRepo = pageDetect.isGlobalSearchResults()
		// Look for the link on the line number
		? getRepo($('.blob-num a', wrapper.parentElement!).href)
		: getRepo();
	// Some non-repo pages like gists have issue references #3844
	// They make no sense, but we still want `linkifyURLs` to run there
	if (!currentRepo) {
		return;
	}

	// $$optional because the content might not have any comments
	for (const element of $$optional('.pl-c', wrapper)) {
		linkifyIssues(currentRepo, element);
	}
}

// The new file viewer covers the code with a textarea, so the links can only be found by position #6336
function getLinkAt({clientX: x, clientY: y}: MouseEvent): HTMLAnchorElement | undefined {
	return $$optional<HTMLAnchorElement>('.react-code-lines a.' + linkifiedUrlClass)
		.find(link =>
			[...link.getClientRects()].some(({left, right, top, bottom}) => x >= left && x <= right && y >= top && y <= bottom)
		);
}

function openCoveredLink(event: DelegateEvent<MouseEvent, HTMLTextAreaElement>): void {
	const {selectionStart, selectionEnd} = event.delegateTarget;
	// Ignore right clicks and text selections
	const link = event.button < 2 && selectionStart === selectionEnd && getLinkAt(event);
	if (!link) {
		return;
	}

	if (event.button === 1 || event.metaKey || event.ctrlKey || event.shiftKey) {
		window.open(link.href, '_blank', 'noopener');
	} else {
		// eslint-disable-next-line byo/prefer-visit-ajaxed-page -- Arbitrary URL, not necessarily a GitHub page
		location.assign(link.href);
	}
}

function setCursor(event: DelegateEvent<MouseEvent, HTMLTextAreaElement>): void {
	event.delegateTarget.style.cursor = getLinkAt(event) ? 'pointer' : '';
}

function init(signal: AbortSignal): void {
	observe(codeElementsSelector, linkifyContent, {signal});

	const textarea = '#read-only-cursor-text-area';
	delegate(textarea, 'click', openCoveredLink, {signal});
	delegate(textarea, 'auxclick', openCoveredLink, {signal});
	delegate(textarea, 'mousemove', setCursor, {signal});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.hasCode,
	],
	init,
});

/*

## Test URLs

- URLs/issues in comments: https://github.com/refined-github/sandbox/pull/98
- URLs in PR files: https://github.com/refined-github/refined-github/pull/546/files#diff-7296d5f600098588b0af5ec9c84486593be79164f97406a0fc3c4ef5211ab2f9
- URLs in regular files: https://github.com/refined-github/refined-github/blob/3f5fc489e417d4f4a14da5ea423775e9ca9246fd/source/features/copy-markdown.js#L45 (broken: #6336)
- Issue reference in file: https://github.com/refined-github/refined-github/blob/2ade9a84b1894c7879fab9d3e2d045e876f941a6/source/features/sort-issues-by-update-time.tsx#L18 (broken: #6336)
- Code Search: https://github.com/search?q=repo%3AKatsuteDev%2FBackground+marketplace&type=code
- Code Search: https://github.com/search?q=%2F%23%5Cd%7B4%2C%7D%2F+language%3Atypescript&type=code
- Code Search that might break: https://github.com/search?q=path%3A.npmrc&type=code
- Clipped URL that shouldn't be linkified: https://github.com/sindresorhus/linkify-urls/pull/40#pullrequestreview-1593302757

*/
