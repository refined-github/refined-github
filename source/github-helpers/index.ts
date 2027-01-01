import elementReady from 'element-ready';
import {isAlteredClick} from 'filter-altered-clicks';
import * as pageDetect from 'github-url-detection';
import memoize from 'memoize';
import {$, $optional, closestElementOptional, elementExists} from 'select-dom';
import compareVersions from 'tiny-version-compare';
import {assert} from 'ts-extras';
import type {RequireAtLeastOne} from 'type-fest';

import {is} from '../helpers/css-selectors.js';
import type {UnslashedString} from '../types.js';
import getCommentAuthor from './get-comment-author.js';
import {branchSelector} from './selectors.js';

// Re-export for convenience
export const {getRepositoryInfo: getRepo, getCleanPathname, getLoggedInUser} = pageDetect.utils;

export function getConversationNumber({pathname}: URL | Location = location): number | undefined {
	const [, _owner, _repo, type, prNumber] = pathname.split('/', 5);
	return (type === 'pull' || type === 'issues') && Number(prNumber) ? Number(prNumber) : undefined;
}

export const isMac = navigator.userAgent.includes('Macintosh');

export function buildRepoUrl<S extends string>(
	...pathParts: RequireAtLeastOne<Array<UnslashedString<S> | number>, 0>
): string {
	for (const part of pathParts) {
		if (typeof part === 'string' && /^\/|\/$/.test(part)) {
			throw new TypeError('The path parts shouldn’t start or end with a slash: ' + part);
		}
	}

	return [location.origin, getRepo()?.nameWithOwner, ...pathParts].join('/');
}

export function getForkedRepo(): `${string}/${string}` | undefined {
	// TODO: Drop octolytics in May 2027
	const meta = $optional('meta[name="octolytics-dimension-repository_parent_nwo"]')?.content
		?? $optional('[data-testid="fork-parent"] a')?.pathname.slice(1);
	return meta as `${string}/${string}` | undefined;
}

export function parseTag(tag: string): {version: string; namespace: string} {
	const {namespace = '', version = ''} = /(?:(?<namespace>.*)@)?(?<version>[^@]+)/.exec(tag)?.groups ?? {};
	return {namespace, version};
}

export function isUsernameAlreadyFullName(username: string, realname: string): boolean {
	// Normalize both strings
	username = username
		.replaceAll('-', '')
		.toLowerCase();
	realname = realname
		.normalize('NFD')
		// Remove diacritics, punctuation and spaces
		// https://stackoverflow.com/a/37511463/288906
		// https://www.freecodecamp.org/news/what-is-punct-in-regex-how-to-match-all-punctuation-marks-in-regular-expressions/
		.replaceAll(/[\s\p{Diacritic}\p{Punctuation}]/gu, '')
		.toLowerCase();

	return username === realname;
}

const validVersion = /^[rv]?\d+(?:\.\d+)+/;
const isPrerelease = /^[rv]?\d+(?:\.\d+)+-\d/;
export function getLatestVersionTag(tags: string[]): string {
	// Some tags aren't valid versions; comparison is meaningless.
	// Just use the latest tag returned by the API (reverse chronologically-sorted list)
	if (tags.some(tag => !validVersion.test(tag))) {
		return tags[0];
	}

	// Exclude pre-releases
	let releases = tags.filter(tag => !isPrerelease.test(tag));
	if (releases.length === 0) { // They were all pre-releases; undo.
		releases = tags;
	}

	let latestVersion = releases[0];
	for (const release of releases) {
		if (compareVersions(latestVersion, release) < 0) {
			latestVersion = release;
		}
	}

	return latestVersion;
}

// https://github.com/idimetrix/text-case/blob/master/packages/upper-case-first/src/index.ts
export function upperCaseFirst(input: string): string {
	return input.charAt(0).toUpperCase() + input.slice(1).toLowerCase();
}

const cachePerPage = {
	cacheKey: () => location.pathname,
};

/** Is tag or commit, with elementReady */
export const isPermalink = memoize(async () => {
	// No need for getCurrentGitRef(), it's a simple and exact check
	if (/^[\da-f]{40}$/.test(location.pathname.split('/', 5)[4])) {
		// It's a commit
		return true;
	}

	// Awaiting only the branch selector means it resolves early even if the icon tag doesn't exist, whereas awaiting the icon tag would wait for the DOM ready event before resolving.
	return elementExists(
		'.octicon-tag', // Tags have an icon
		await elementReady(branchSelector),
	);
}, cachePerPage);

export function isRefinedGitHubRepo(): boolean {
	return location.pathname.startsWith('/refined-github/refined-github');
}

export function isAnyRefinedGitHubRepo(): boolean {
	return /^\/refined-github\/.+/.test(location.pathname);
}

export function isRefinedGitHubYoloRepo(): boolean {
	return location.pathname.startsWith('/refined-github/yolo');
}

export async function isArchivedRepoAsync(): Promise<boolean> {
	// Load the bare minimum for `isArchivedRepo` to work
	await elementReady('main > div');

	// DOM-based detection, we want awaitDomReady: false, so it needs to be here
	return pageDetect.isArchivedRepo();
}

export const userCanLikelyMergePr = (): boolean => elementExists('.discussion-sidebar-item .octicon-lock');

const navigationBarSelector = is(
	'.GlobalNav',
	// Remove after June 2026
	'.js-repo-nav',
);

export function areIssuesEnabled(): boolean {
	const repo = getRepo()!;
	return elementExists(`${navigationBarSelector} a[href^="/${repo.nameWithOwner}/issues"]`);
}

export function areDiscussionsEnabled(): boolean {
	const repo = getRepo()!;
	return elementExists(`${navigationBarSelector} a[href^="/${repo.nameWithOwner}/discussions"]`);
}

export const cacheByRepo = (): string => getRepo()!.nameWithOwner;

// Commit lists for files and folders lack a branch selector
export const isRepoCommitListRoot = (): boolean =>
	pageDetect.isRepoCommitList() && document.title.startsWith('Commits');

export const isUrlReachable = memoize(async (url: string): Promise<boolean> => {
	const {ok: isOk} = await fetch(url, {method: 'head'});
	return isOk;
});

// Don't make the argument optional, sometimes we really expect it to exist and want to throw an error
export function extractCurrentBranchFromBranchPicker(branchPicker: HTMLElement): string {
	// The branch name is always in the DOM in full, even when it's visually clipped
	return branchPicker.textContent.trim();
}

/** Trigger a conversation update if the view is out of date */
// https://github.com/refined-github/refined-github/issues/2465#issuecomment-567173300
export function triggerConversationUpdate(): void {
	const marker = $('.js-timeline-marker');
	marker.dispatchEvent(
		new CustomEvent('socket:message', {
			bubbles: true,
			detail: {data: {gid: marker.dataset.gid}},
		}),
	);
}

// Fix z-index issue https://github.com/refined-github/refined-github/pull/7430
export function fixFileHeaderOverlap(child: Element): void {
	// In the sidebar the container is not present and this fix is not needed
	closestElementOptional('.container', child)?.classList.add('rgh-z-index-5');
}

export function multilineAriaLabel(...lines: string[]): string {
	return lines.join('\n');
}

export function scrollIntoViewIfNeeded(element: Element): void {
	// @ts-expect-error No Firefox support https://developer.mozilla.org/docs/Web/API/Element/scrollIntoViewIfNeeded
	(element.scrollIntoViewIfNeeded ?? element.scrollIntoView).call(element);
}

export function getConversationBody(): Element {
	return $([
		'.react-issue-body', // Issues
		'.js-command-palette-pull-body', // PRs
	]);
}

// Issues don't include the author in the title. PRs don't have a "conversation body" on the Files tab.
const prTitleExtractionRegex = /\bby (?<author>[^·]+?) · Pull Request #\d+ · [^/\\]+\/[^/\\]+$/;
export function getConversationAuthor(): string {
	if (pageDetect.isPR()) {
		const match = prTitleExtractionRegex.exec(document.title);
		assert(match, 'Failed to extract PR author from title: ' + document.title);
		return match.groups!.author;
	}

	return getCommentAuthor(getConversationBody());
}

export function isOwnConversation(): boolean {
	return getConversationAuthor() === getLoggedInUser();
}

export function assertCommitHash(hash: string): void {
	if (!/^[0-9a-f]{40}$/.test(hash)) {
		throw new Error('Invalid commit hash: ' + hash);
	}
}

export function assertUsername(username: string | undefined): asserts username is string {
	if (!username || /[^\w-]/.test(username)) {
		throw new TypeError('Expected a username, got ' + username);
	}
}

/** Use instead of location.assign(). Pass the click event to respect modifier keys and middle clicks */
export function visitPage(url: string, event?: MouseEvent | React.MouseEvent): void {
	event?.preventDefault();
	const {href, origin} = new URL(url, location.href);
	if (event && isAlteredClick(event)) {
		window.open(href, '_blank');
		return;
	}

	// The Ajax frame only works within the current repository
	const repo = getRepo(href);
	if (!repo || origin !== location.origin || repo.nameWithOwner !== getRepo()?.nameWithOwner) {
		location.assign(href); // eslint-disable-line byo/prefer-visit-page -- This is the helper
		return;
	}

	const anchor = document.createElement('a');
	anchor.setAttribute('data-turbo-frame', 'repo-content-turbo-frame');
	anchor.href = href;
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
}

/** Can be used to close modals or popovers */
export function pressEscapeKey(): void {
	document.body.dispatchEvent(
		new KeyboardEvent('keydown', {
			key: 'Escape',
			code: 'Escape',
			keyCode: 27,
			which: 27,
			bubbles: true,
			cancelable: true,
		}),
	);
}
