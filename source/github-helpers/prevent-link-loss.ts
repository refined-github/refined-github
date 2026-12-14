/* eslint-disable regexp/prefer-named-capture-group -- Messes with the whole logic */
/* eslint-disable max-params -- These match the native `String#replace` signature */
import type {RepositoryInfo} from 'github-url-detection';
import {replaceFieldText} from 'text-field-edit';

import {getConversationNumber, getRepo} from './index.js';

function getRepoReference(currentRepo: RepositoryInfo | undefined, repoNameWithOwner: string, delimiter = ''): string {
	return repoNameWithOwner === currentRepo!.nameWithOwner ? '' : repoNameWithOwner + delimiter;
}

// TODO: Drop after we drop Safari <18.2 support https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/escape
const escapeRegex = (string: string): string => string.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);
const prCommitPathnameRegex =
	/[/]([^/]+[/][^/]+)[/]pull[/](\d+)[/](?:commits|changes)[/]([\da-f]{7})[\da-f]{33}(?:[.]{2}([\da-f]{40}|HEAD))?(?:#[\w-]+)?\b/;
export const prCommitUrlRegex = new RegExp(
	String.raw`\b` + escapeRegex(location.origin) + prCommitPathnameRegex.source,
	'gi',
);

const prComparePathnameRegex = /[/]([^/]+[/][^/]+)[/]compare[/](.+)(#diff-[\d\-LRa-f]+)/;
export const prCompareUrlRegex = new RegExp(
	String.raw`\b` + escapeRegex(location.origin) + prComparePathnameRegex.source,
	'gi',
);

const discussionPathnameRegex = /[/]([^/]+[/][^/]+)[/]discussions[/](\d+)[?][^\s#]+(#[\w-]+)?\b/;
export const discussionUrlRegex = new RegExp(
	String.raw`\b` + escapeRegex(location.origin) + discussionPathnameRegex.source,
	'gi',
);

// To be used as replacer callback in string.replace() for PR commit links
export function preventPrCommitLinkLoss(
	url: string,
	repoNameWithOwner: string,
	pr: string,
	commit: string,
	commit2: string | undefined,
	index: number,
	fullText: string,
): string {
	if (fullText[index + url.length] === ')') {
		return url;
	}

	const currentPr = getConversationNumber();
	const prReference = currentPr && Number(pr) === currentPr ? '(this PR)' : `(#${pr})`;
	const commitReference = commit2 ? commit + '..' + commit2.slice(0, 7) : commit;
	return `[${getRepoReference(getRepo(), repoNameWithOwner, '@')}\`${commitReference}\` ${prReference}](${url})`;
}

// To be used as replacer callback in string.replace() for compare links
export function preventPrCompareLinkLoss(
	url: string,
	repoNameWithOwner: string,
	compare: string,
	hash: string,
	index: number,
	fullText: string,
): string {
	if (fullText[index + url.length] === ')') {
		return url;
	}

	return `[${getRepoReference(getRepo(), repoNameWithOwner, '@')}\`${compare}\`${hash.slice(0, 16)}](${url})`;
}

// To be used as replacer callback in string.replace() for discussion links
export function preventDiscussionLinkLoss(
	url: string,
	repoNameWithOwner: string,
	discussion: string,
	comment: string,
	index: number,
	fullText: string,
): string {
	if (fullText[index + url.length] === ')') {
		return url;
	}

	return '[' + getRepoReference(getRepo(), repoNameWithOwner) + '#' + discussion + (comment ? ' (comment)' : '') + ']('
		+ url + ')';
}

export function isVulnerableToLinkLoss(value: string): boolean {
	// The replacement logic is not just in the regex, so it alone can't be used to detect the need for the replacement
	return value !== value.replace(prCommitUrlRegex, preventPrCommitLinkLoss)
		|| value !== value.replace(prCompareUrlRegex, preventPrCompareLinkLoss)
		|| value !== value.replace(discussionUrlRegex, preventDiscussionLinkLoss);
}

export function avoidLinkLoss(field: HTMLTextAreaElement): void {
	replaceFieldText(field, prCommitUrlRegex, preventPrCommitLinkLoss);
	replaceFieldText(field, prCompareUrlRegex, preventPrCompareLinkLoss);
	replaceFieldText(field, discussionUrlRegex, preventDiscussionLinkLoss);
}
