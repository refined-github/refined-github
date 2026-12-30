import * as pageDetect from 'github-url-detection';
import oneEvent from 'one-event';

import features from '../feature-manager.js';
import {visitPage} from '../github-helpers/index.js';
import SearchQuery from '../github-helpers/search-query.js';
import observe from '../helpers/selector-observer.js';
import {newIssueModalDeadLinks} from './new-tab-links.js';

/** Keep the original URL on the element so that `shorten-links` can use it reliably #5890 */
export function saveOriginalHref(link: HTMLAnchorElement): void {
	link.dataset.originalHref ??= link.href;
}

// Stops GitHub's router, which uses its own URL instead of the altered `href`
function visitSortedList(event: MouseEvent): void {
	event.stopPropagation();
	visitPage((event.currentTarget as HTMLAnchorElement).href, event);
}

async function updateLink(link: HTMLAnchorElement): Promise<void> {
	if (link.host !== location.host) {
		return;
	}

	// Avoid conflict with `new-tab-links` in New Issue modal
	// https://github.com/refined-github/refined-github/pull/9640/changes#r3328459390
	if (link.matches(newIssueModalDeadLinks)) {
		return;
	}

	// Pick only links to lists, not single issues
	// + skip pagination links
	// + skip pr/issue filter dropdowns (some are lazyloaded)
	if (pageDetect.isIssueOrPRList(link)) {
		// Avoid rewriting /labels/ URLs until the last moment
		// https://github.com/refined-github/refined-github/issues/7205
		if (pageDetect.isRepoTaxonomyIssueOrPRList(link)) {
			await oneEvent(link, 'click', {filter: event => (event as MouseEvent).which < 2});
		}

		saveOriginalHref(link);

		const newUrl = SearchQuery.from(link).prepend('sort:updated-desc').href;

		// Preserve relative attributes as such #5435
		const isRelativeAttribute = link.getAttribute('href')!.startsWith('/');
		link.href = isRelativeAttribute ? newUrl.replace(location.origin, '') : newUrl;

		// The sidebar's router ignores the altered `href` #9927
		if (link.dataset.component === 'NavList.Item') {
			link.addEventListener('click', visitSortedList);
		}
	}

	// Also sort projects #4957
	if (!pageDetect.isProjects()) {
		return;
	}

	saveOriginalHref(link);

	// Projects use a different parameter name so don't use SearchQuery
	const search = new URLSearchParams(link.search);
	const query = search.get('query') ?? 'state:open'; // Default value query is missing
	search.set('query', 'sort:updated-desc ' + query);
	link.search = search.toString();
}

function init(signal: AbortSignal): void {
	// Get links that don't already have a specific sorting or pagination applied
	// Excludes /pulls/* and /issues/* global pages since they're already sorted by update time #9604
	observe(
		`
			a:is(
				[href*="/issues"],
				[href*="/pulls"],
				[href*="/projects"],
				[href*="/labels/"]
			):not(
				[href^="/pulls"],
				[href^="/issues"],

				[href*="/issues/labels"],
				[href*="/issues/views"],
				[href*="sort%3A"],
				[href*="page="],
				.issues-reset-query,
				.pagination *,
				.table-list-header-toggle *
			)
		`,
		updateLink,
		{signal},
	);
}

void features.add(import.meta.url, {
	init,
});

/*

Test URLs

Live links, these should be altered to include the `sort:updated-desc` query parameter:

- https://github.com/refined-github/refined-github/pulls
- https://github.com/refined-github/refined-github/labels/bug
- Sidebar links: https://github.com/refined-github/refined-github/issues

*/
