import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$, $$, $optional} from 'select-dom';

import features from '../feature-manager.js';
import GitHubFileUrl from '../github-helpers/github-file-url.js';
import {buildRepoUrl} from '../github-helpers/index.js';
import observe from '../helpers/selector-observer.js';

function linkifyQuickPr(element: HTMLElement): void {
	const branchUrl = buildRepoUrl('tree', element.textContent);
	element.replaceWith(
		<span className="commit-ref">
			<a className="no-underline" href={branchUrl} data-turbo-frame="repo-content-turbo-frame">
				{element.textContent}
			</a>
		</span>,
	);
}

function linkifyHovercard(hydroView: HTMLElement): void {
	const hovercard = hydroView.parentElement!;
	const {href} = $('a.Link--primary', hovercard);

	for (const reference of $$('.commit-ref', hovercard)) {
		const url = new GitHubFileUrl(href).assign({
			route: 'tree',
			// The text is `branch` or `user:branch`; branch names can't contain colons
			branch: reference.textContent.trim().split(':').at(-1)!,
		});

		const user = $optional('.user', reference);
		if (user) {
			url.user = user.textContent;
		}

		reference.replaceChildren(
			<a className="no-underline" href={url.href} data-turbo-frame="repo-content-turbo-frame">
				{[...reference.childNodes]}
			</a>,
		);
	}
}

async function quickPrInit(signal: AbortSignal): Promise<void> {
	observe('.branch-name', linkifyQuickPr, {signal});
}

function hovercardInit(signal: AbortSignal): void {
	observe('div[data-hydro-view*="pull-request-hovercard-hover"]', linkifyHovercard, {signal});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isQuickPR,
	],
	init: quickPrInit,
}, {
	init: hovercardInit,
});

/*

Test URLs:

https://github.com/refined-github/sandbox/compare/default-a...quick-pr-branch?quick_pull=1
https://github.com ("Recent activity" box in left sidebar, hover a PR)

*/
