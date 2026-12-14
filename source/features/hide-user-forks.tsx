import features from '../feature-manager.js';
import {not} from '../helpers/css-selectors.js';
import onetime from '../helpers/onetime.js';
import observe from '../helpers/selector-observer.js';

function addSourceTypeToLink(link: HTMLAnchorElement): void {
	const search = new URLSearchParams(link.search);
	search.set('type', 'source');
	link.search = String(search);
}

// Organization repo lists ignore `type=source`, so use the query of their native "Sources" filter
function addSourcesQueryToLink(link: HTMLAnchorElement): void {
	const search = new URLSearchParams(link.search);
	search.set('q', 'mirror:false fork:false archived:false');
	link.search = String(search);
}

const skipUrlsWithType = not(
	'[href*="&type="]',
	'.issues-reset-query',
);

const skipUrlsWithQuery = not(
	'[href*="?q="]',
	'[href*="&q="]',
);

const userSelector = 'a[href*="?tab=repositories"]:is([href^="/"], [href^="' + location.origin + '/"])'
	+ skipUrlsWithType;
const organizationSelector = 'a[href*="/repositories"]:is([href^="/orgs/"], [href^="' + location.origin + '/orgs/"])'
	+ skipUrlsWithQuery;

function initOnce(): void {
	observe(userSelector, addSourceTypeToLink);
	observe(organizationSelector, addSourcesQueryToLink);
}

void features.add(import.meta.url, {
	// No `include` necessary
	init: onetime(initOnce),
});

/*

## Test URLs

- https://github.com/fregante?tab=repositories
- https://github.com/orgs/refined-github/repositories
- The "Your repositories" link in the user dropdown in the header
- The "Repositories" tab in
	- https://github.com/fregante
	- https://github.com/refined-github

*/
