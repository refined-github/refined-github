import cx from 'clsx';
import delegate, {type DelegateEvent} from 'delegate-it';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';

import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import {userHasPushAccess} from '../github-helpers/get-user-permission.js';
import {buildRepoUrl, visitAjaxedPage} from '../github-helpers/index.js';
import parseCompareUrl from '../github-helpers/parse-compare-url.js';
import showToast from '../github-helpers/toast.js';
import {getIdentifiers} from '../helpers/feature-helpers.js';
import observe from '../helpers/selector-observer.js';

const feature = getIdentifiers(import.meta.url);

async function handler({delegateTarget: button}: DelegateEvent<MouseEvent, HTMLButtonElement>): Promise<void> {
	const {base, head} = parseCompareUrl(location.pathname)!;
	if (!confirm(`Fast-forward ${base.branch} to ${head.branch}?`)) {
		return;
	}

	button.disabled = true;
	await showToast(async () => {
		const {object} = await api.v3('git/ref/heads/' + head.branch);
		await api.v3('git/refs/heads/' + base.branch, {
			method: 'PATCH',
			body: {sha: object.sha},
		});
	}, {
		message: 'Fast-forwarding…',
		doneMessage: 'Fast-forwarded',
	});

	visitAjaxedPage(buildRepoUrl('commits', base.branch));
}

function add(anchor: HTMLElement): void {
	anchor.before(
		<button type="button" className={cx('btn my-3 tmp-my-3', feature.class)}>
			Quick merge
		</button>,
	);
}

function init(signal: AbortSignal): void {
	delegate(feature.selector, 'click', handler, {signal});
	observe('.js-compare-pr', add, {signal});
}

function isSameRepoCompare(): boolean {
	const comparison = parseCompareUrl(location.pathname);
	return Boolean(comparison && !comparison.isCrossRepo);
}

void features.add(import.meta.url, {
	asLongAs: [
		pageDetect.isCompare,
		isSameRepoCompare,
		userHasPushAccess,
	],
	requiresToken: true,
	init,
});

/*

Test URLs:

https://github.com/refined-github/sandbox/compare/default-a...github-moji

*/
