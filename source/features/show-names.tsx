import batchedFunction from 'batched-function';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {closestElementOptional} from 'select-dom';

import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import {getLoggedInUser, isUsernameAlreadyFullName} from '../github-helpers/index.js';
import attachElement from '../helpers/attach-element.js';
import {is, not} from '../helpers/css-selectors.js';
import {removeTextNodeContaining} from '../helpers/dom-utils.js';
import observe from '../helpers/selector-observer.js';

async function dropExtraCopy(link: HTMLAnchorElement): Promise<void> {
	// Drop 'commented' label to shorten the copy
	const commentedNode = link.parentNode!.nextSibling;
	if (commentedNode && closestElementOptional('.timeline-comment-header', link)) {
		// "left a comment" appears in the main comment of reviews
		removeTextNodeContaining(commentedNode, /commented|left a comment/);
	}
}

function createElement(element: HTMLAnchorElement, fullName: string): JSX.Element {
	const nameElement = (
		<span className="color-fg-muted css-truncate d-inline-block no-wrap">
			{/* .css-truncate-target sets display: inline-block and confines bidi overrides #8191 */}
			(<span className="css-truncate-target" style={{maxWidth: '200px'}}>{fullName}</span>)
		</span>
	);

	if (
		element.matches([
			'.feed-item-content *',
			// PR event:
			//  - https://github.com/refined-github/refined-github/pull/8970#event-22710755292
			//  - https://github.com/refined-github/refined-github/pull/8970#event-22710646301
			// `readable-title-change-events` adds gap to rename events
			'.TimelineItem-body:not(:has(> del.markdown-title)) > *',
			// Reference event: https://github.com/refined-github/refined-github/pull/9041#ref-issue-4028015976
			'.TimelineItem-body > div > *',
			// Issue comment title
			'[class*="TitleContainer"] > *',
		])
	) {
		nameElement.classList.add('ml-1');
	} else if (
		element.matches(
			// Issue event:
			//  - https://github.com/refined-github/sandbox/issues/3#event-5474574930
			//  - https://github.com/refined-github/sandbox/issues/3#event-10265481248
			// Username in issue events already has left margin
			// Rename events use `gap` for spacing
			'[class*="timelineBodyContent"]:not(:has(> [class*="RenamedTitleEvent"])) *',
		)
	) {
		nameElement.classList.add('mr-1');
	}

	return nameElement;
}

function appendName(element: HTMLAnchorElement, fullName: string): void {
	// If it's a regular comment author, add it outside <strong> otherwise it's something like "User added some commits"
	const {parentElement} = element;
	const insertionPoint = parentElement!.tagName === 'STRONG' ? parentElement! : element;

	// React might create a new label without removing the old one
	// https://github.com/refined-github/refined-github/issues/8478
	attachElement(insertionPoint, {after: () => createElement(element, fullName)});
}

async function updateLinks(found: HTMLAnchorElement[]): Promise<void> {
	const users = Map.groupBy(
		// Exclude nested items https://github.com/refined-github/refined-github/pull/8661
		found.filter(element => element.textContent.trim() === element.href.split('/').pop()),
		element => element.textContent.trim(),
	);
	const currentUser = getLoggedInUser()!;
	const currentUserElements = users.get(currentUser);
	if (currentUserElements) {
		users.delete(currentUser);
	}

	users.delete('ghost'); // Consider using `github-reserved-names` if more exclusions are needed

	if (users.size === 0) {
		return;
	}

	const names = await api.v4(
		[...users.keys()].map(username => api.escapeKey(username) + `: user(login: "${username}") { name }`).join(','),
	);

	for (const [username, elements] of users) {
		const userKey = api.escapeKey(username);
		const {name: fullName} = names[userKey];

		// Could be `null` if not set or empty string if consisting only of emojis
		const fullNameWithoutEmoji = fullName?.replaceAll(/\p{RGI_Emoji}/gv, '').trim();
		if (!fullNameWithoutEmoji) {
			continue;
		}

		for (const element of elements) {
			if (isUsernameAlreadyFullName(username, fullNameWithoutEmoji)) {
				element.textContent = fullNameWithoutEmoji;
			} else {
				appendName(element, fullNameWithoutEmoji);
			}
		}
	}
}

const updateLink = batchedFunction(updateLinks, {delay: 200});

function updateDom(link: HTMLAnchorElement): void {
	// `dropExtraCopy` is async so that errors in this part don't break the entire feature
	void dropExtraCopy(link);

	updateLink(link);
}

// `a` selector needed to skip commits by non-GitHub users
const authorLinks = [
	// Old views
	'.js-discussion a.author',
	'.inline-comments a.author',
	// React-based views
	'[data-testid="comment-header"] a[data-testid="avatar-link"]',
	'a[data-testid="issue-body-header-author"]',
	'a[class*="eventActorLink"]',
] as const;

const authorLinksException = [
	// # targets mannequins #6504
	'[href="#"]',
	'[href*="/apps/"]',
	'[href*="/marketplace/"]',
	'[data-hovercard-type="organization"]',
	// For GHE: https://github.com/refined-github/refined-github/issues/7232#issuecomment-1910803157
	'[show_full_name="true"]',
] as const;

async function init(signal: AbortSignal): Promise<void> {
	observe(
		[
			is(authorLinks) + not(authorLinksException),

			// On dashboard
			// `.Link--primary` excludes avatars
			// [aria-label="card content"] excludes links in cards #6530 #6915
			'#dashboard a.Link--primary[data-hovercard-type="user"]:not([aria-label="card content"] *)',
			'.feed-item-content header a.Link--primary',
		],
		updateDom,
		{signal},
	);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isFeed,
		pageDetect.hasComments,
	],
	requiresToken: true,
	init,
});

/*

Test URLs:

- issue: https://togithub.com/isaacs/github/issues/297
- PR with reviews: https://togithub.com/rust-lang/rfcs/pull/2544
- mannequins: https://togithub.com/python/cpython/issues/67591
- feed: https://github.com/feed

Special cases:

- RTL: https://github.com/refined-github/refined-github/issues/8191
- Bidi override case 1: https://togithub.com/FortAwesome/Font-Awesome/issues/2465
- Bidi override case 2: https://togithub.com/w3c/webdriver/issues/385#issuecomment-598407238
- With emoji: https://togithub.com/typescript-eslint/tsgolint/pull/2

*/
