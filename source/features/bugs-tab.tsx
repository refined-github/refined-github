import elementReady from 'element-ready';
import * as pageDetect from 'github-url-detection';
import BugIcon from 'octicons-plain-react/Bug';
import {writable} from 'svelte/store';
import {assert} from 'ts-extras';
import {CachedFunction} from 'webext-storage-cache';

import {addTab} from '../components/extensible-nav-store.js';
import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import isBugLabel from '../github-helpers/bugs-label.js';
import {buildRepoUrl, cacheByRepo, getRepo} from '../github-helpers/index.js';
import SearchQuery from '../github-helpers/search-query.js';
import onetime from '../helpers/onetime.js';
import type {FeatureInitResult} from '../types.js';
import CountExactBugs from './bugs-tab-exact.gql';
import CountBugs from './bugs-tab.gql';

type Bugs = {
	label?: string;
	count: number;
};

function getFullSearchQuery(bugsLabel: string | undefined): string {
	return bugsLabel ? `(label:${SearchQuery.escapeValue(bugsLabel)} OR type:Bug)` : 'type:Bug';
}

async function countBugs(): Promise<Bugs> {
	type ApiResponse = {
		typeBug: {
			totalCount: number;
		};
		issues: {
			totalCount: number;
		};
		labels: {
			nodes: Array<{
				name: string;
				issues: {
					totalCount: number;
				};
			}>;
		};
	};
	const {repository} = await api.v4(CountBugs) as {repository: ApiResponse};
	const bugTypeCount = repository.typeBug.totalCount;

	let label = repository.labels.nodes.find(({name}) => name === 'bug');
	label ??= repository.labels.nodes.find(({name}) => isBugLabel(name));

	// Label might not be found if the repo uses a non-standard bug label name
	const bugLabelCount = label?.issues.totalCount ?? 0;
	const bugCount = Math.max(bugTypeCount, bugLabelCount);

	return {
		// Missing when the repo has no bug label, such as one that only uses the Bug issue type
		label: label?.name,

		// GitHub bug: labelled issues are counted even if issues are disabled
		count: Math.min(bugCount, repository.issues.totalCount),
	};
}

async function countExactBugs(query: string): Promise<number> {
	const {search} = await api.v4(CountExactBugs, {
		variables: {query: `repo:${getRepo()!.nameWithOwner} ${query}`},
	});

	return search.issueCount;
}

const exactBugs = new CachedFunction('exact-bugs', {
	updater: countExactBugs,
	maxAge: {minutes: 30},
	staleWhileRevalidate: {days: 4},
	cacheKey: cacheByRepo,
});

const bugs = new CachedFunction('bugs', {
	updater: countBugs,
	maxAge: {minutes: 30},
	staleWhileRevalidate: {days: 4},
	cacheKey: cacheByRepo,
});

async function getBugsLabel(): Promise<string | undefined> {
	const cached = await bugs.getCached();
	return cached ? cached.label : 'bug';
}

async function isBugsListing(): Promise<boolean> {
	const query = SearchQuery.from(location);
	const bugsLabel = await getBugsLabel();
	return (bugsLabel !== undefined && query.includes('label:' + SearchQuery.escapeValue(bugsLabel)))
		|| query.includes(getFullSearchQuery(bugsLabel));
}

async function addBugsTabOnce(): Promise<FeatureInitResult> {
	// Query API as early as possible, even if it's not necessary on archived repos
	const bugsPromise = bugs.get();

	// On a label:bug listing:
	// - always show the tab, as soon as possible
	// - update the count later
	// On other pages:
	// - only show the tab if needed
	if (!(await isBugsListing())) {
		const {count} = await bugsPromise;
		if (count === 0) {
			return false;
		}
	}

	const {href, query} = new SearchQuery(buildRepoUrl('issues'))
		.append(getFullSearchQuery(await getBugsLabel()));

	const counter = writable<number | undefined>();
	addTab({
		id: 'rgh-bugs',
		href,
		label: 'Bugs',
		icon: BugIcon,
		counter,
		// eslint-disable-next-line @typescript-eslint/no-use-before-define -- TODO later, smaller diff now
		selected: isBugsTabSelected,
	}, 'pull-requests');

	// Update bugs count
	let count: number;
	try {
		({count} = await bugsPromise);
		counter.set(count);
	} catch (error) {
		counter.set(undefined);
		throw error; // Likely an API call error that will be handled by the init
	}

	// Count again once we know the label, without delaying the initial tag appearance
	const exactCount = await exactBugs.get(query);
	// GitHub bug: https://github.com/refined-github/refined-github/pull/10117
	assert(exactCount > 0, `Compound bug search returned zero results when about ${count} were expected`);
	counter.set(exactCount);
}

async function removePinnedIssues(): Promise<void> {
	// TODO: Move to CSS, but it needs to be removed when the user navigates away from the bugs tab
	const pinnedIssues = await elementReady('ul[class*="PinnedIssues-module__area"]', {
		waitForChildren: false,
		stopOnDomReady: false,
		signal: AbortSignal.timeout(1000),
	});

	// The repo might not have any pinned issues
	pinnedIssues?.remove();
}

async function isBugsTabSelected(): Promise<boolean> {
	// Early return when it's certain that it's not selected.
	// This avoids delaying the `selected` check for other tabs.
	if (!pageDetect.isRepoIssueList() && !pageDetect.isIssue()) {
		return false;
	}

	const {count, label} = await bugs.get();
	if (count === 0) {
		return false;
	}

	if (
		(label !== undefined && pageDetect.isRepoTaxonomyIssueOrPRList()
			&& location.pathname.endsWith('/labels/' + encodeURIComponent(label)))
		|| (pageDetect.isRepoIssueList() && (await isBugsListing()))
	) {
		// TODO: eh. This side effect should be moved
		void removePinnedIssues();
		return true;
	}

	return label !== undefined
		&& pageDetect.isIssue()
		&& Boolean(await elementReady(`#partial-discussion-sidebar .IssueLabel[data-name="${label}"]`));
}

void features.add(import.meta.url, {
	asLongAs: [
		pageDetect.hasRepoHeader,
		// Some repos may disable issues altogether
		() => Boolean(elementReady('li[data-tab-item="issues"]', {waitForChildren: false})),
	],
	requiresToken: true,
	init: onetime(addBugsTabOnce),
});

/*

Test URLs:

- label:bug https://github.com/refined-github/refined-github/issues
- label:"Type: Bug" https://github.com/react/react/issues
- type:Bug: https://github.com/keepassxreboot/keepassxc/issues
- Issues disabled: https://github.com/bfred-it-org/no-issues/labels
- only type:Bug, no label https://github.com/udecode/plate/issues

*/
