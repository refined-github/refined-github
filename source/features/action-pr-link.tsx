import * as pageDetect from 'github-url-detection';
import {$, closestElement} from 'select-dom';

import features from '../feature-manager.js';
import {getConversationNumber} from '../github-helpers/index.js';
import observe from '../helpers/selector-observer.js';

function setSearchParameter(anchorElement: HTMLAnchorElement, value: string): void {
	const parameters = new URLSearchParams(anchorElement.search);
	parameters.set('pr', value);
	anchorElement.search = String(parameters);
}

async function addForRepositoryActions(prLink: HTMLAnchorElement): Promise<void> {
	const prNumber = prLink.textContent.slice(1);

	const runLink = $('a:has(.Link--primary)', closestElement('.Box-row', prLink));
	setSearchParameter(runLink, prNumber);
}

async function addForPr(actionLink: HTMLAnchorElement): Promise<void> {
	setSearchParameter(actionLink, String(getConversationNumber()));
}

async function addForUsagePage(jobLink: HTMLAnchorElement): Promise<void> {
	setSearchParameter(jobLink, new URLSearchParams(location.search).get('pr')!);
}

async function initForRepositoryActionsPage(signal: AbortSignal): Promise<void> {
	observe('div.Box-row[id^=check_suite_] a[data-hovercard-type="pull_request"]', addForRepositoryActions, {signal});
}

async function initForUsagePage(signal: AbortSignal): Promise<void> {
	observe('.actions-workflow-table a.Link--primary', addForUsagePage, {signal});
}

async function initForPrPage(signal: AbortSignal): Promise<void> {
	// Exclude rgh-link, include isPRCommits
	observe(
		[
			'main [href="/apps/github-actions"] ~ div a.status-actions', // Legacy
			'[data-testid="check-run-item"] a[href*="/actions/runs/"]', // React component on isPRCommits
		],
		addForPr,
		{signal},
	);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isRepositoryActions,
	],
	init: initForRepositoryActionsPage,
}, {
	include: [
		pageDetect.isPR,
	],
	init: initForPrPage,
}, {
	asLongAs: [
		() => new URLSearchParams(location.search).has('pr'),
		() => location.pathname.endsWith('/usage'),
	],
	include: [
		pageDetect.isActionRun,
	],
	init: initForUsagePage,
});

/*

## Test URLs

https://github.com/refined-github/refined-github/actions

https://github.com/refined-github/refined-github/pull/6794

https://github.com/refined-github/refined-github/pull/6794/commits

https://github.com/refined-github/refined-github/actions/runs/51529207222/usage?pr=10493

*/
