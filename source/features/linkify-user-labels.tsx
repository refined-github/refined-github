import './linkify-user-labels.css';

import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$, $optional, closestElementOptional} from 'select-dom';

import features from '../feature-manager.js';
import getCommentAuthor from '../github-helpers/get-comment-author.js';
import {buildRepoUrl} from '../github-helpers/index.js';
import {is} from '../helpers/css-selectors.js';
import observe from '../helpers/selector-observer.js';

function getAuthor(label: HTMLElement): string {
	const prMetadataRow = closestElementOptional([
		'.opened-by',
		'li[class*="listItem"]', // React PR list
	], label);
	if (!prMetadataRow) {
		return getCommentAuthor(label);
	}

	const userPrsLink = $([
		'a[data-hovercard-type="user"]',
		'a[data-testid="author-filter-link"]', // React PR list
	], prMetadataRow);
	// The search query includes `author:username` or `author:app/bot-name`
	const {username} = /author:(?<username>\S+)/.exec(new URL(userPrsLink.href).searchParams.get('q')!)!.groups!;
	return username.replace(/^app\/(?<name>.+)/, '$<name>[bot]');
}

function linkify(label: HTMLElement): void {
	if (closestElementOptional('a', label)) {
		throw new Error('Already linkified, feature needs to be updated');
	}

	const url = new URL(buildRepoUrl('commits'));
	const username = getAuthor(label);
	url.searchParams.set('author', username);

	// Don't move React's nodes: it wouldn't be able to update or remove them
	label.classList.add('rgh-linkify-user-labels-container'); // Keeps the overlay off unrelated elements
	// Already there if `observe` runs again after React rewrote the label's classes
	$optional(':scope > .rgh-linkify-user-labels', label)?.remove();
	label.append(<a className="rgh-linkify-user-labels" href={url.href} aria-label={'Commits by ' + username} />);
}

const ariaLabelSelector = is(
	'[aria-label^="This user is a member"]',
	'[aria-label^="This user has previously committed"]',
	'[aria-label^="You have previously committed"]',
	'[aria-label^="This user has been invited to collaborate"]',
);

function init(signal: AbortSignal): void {
	observe(
		[
			'span[data-testid="comment-author-association"]' + ariaLabelSelector,
			// PRs
			'.tooltipped' + ariaLabelSelector,
		],
		linkify,
		{signal},
	);
}

void features.add(import.meta.url, {
	asLongAs: [
		pageDetect.isRepo,
	],
	include: [
		pageDetect.isPRList,
		pageDetect.hasComments,
	],
	init,
});

/*

Test URLs:

Bot PR
https://togithub.com/webpack/webpack/pull/15926#issue-1264092372

Bot comment
https://togithub.com/webpack/webpack/pull/15926#issuecomment-1149371743

Bot commented on behalf of
https://togithub.com/webpack/webpack/pull/15926#issuecomment-1170670173

Member review
https://github.com/refined-github/refined-github/pull/5721#pullrequestreview-1018226910

Contributor review comment
https://github.com/refined-github/refined-github/pull/5691#discussion_r895191327

Contributor review second comment
https://github.com/refined-github/refined-github/pull/5691#discussion_r895192800

Contributor review second comment in Files tab
https://github.com/refined-github/refined-github/pull/2667/files#r366433031

Member comment on issue
https://github.com/refined-github/sandbox/issues/74#issuecomment-2143792189

Collaborator review comment
https://togithub.com/editorconfig/editorconfig-emacs/pull/389/changes#r2809824690

Pull requests from a contributor
https://github.com/refined-github/refined-github/pulls?q=is%3Apr+author%3Anotlmn

*/
