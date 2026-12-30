import {onAbort} from 'abort-utils';
import cx from 'clsx';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$optional, elementExists} from 'select-dom';

import features from '../feature-manager.js';
import observe from '../helpers/selector-observer.js';

const isSingleHtmlFile = (): boolean => pageDetect.isSingleFile() && /\.html?$/.test(location.pathname);

// `isPublicRepo` doesn't work here because its meta tag is missing on the React file view
const isPrivateRepo = (): boolean => elementExists('header [data-component="Breadcrumbs.Item"] .octicon-lock');

function add(rawButton: HTMLAnchorElement, {signal}: SignalAsOptions): void {
	// The preview service can't access private repos
	if (isPrivateRepo()) {
		return;
	}

	const group = rawButton
		.parentElement! // `div`
		.parentElement!; // `BtnGroup`

	if (elementExists('.rgh-html-preview-link', group)) {
		return;
	}

	const item = (
		<div className={cx('rgh-html-preview-link', rawButton.parentElement!.className)}>
			<a
				className={rawButton.className}
				data-variant="default"
				data-size="small"
				// #3305
				href={'https://refined-github-html-preview.kidonng.workers.dev' + rawButton.pathname}
			>
				Preview
			</a>
		</div>
	);
	group.prepend(item);

	// The next file might not be an HTML file
	onAbort(signal, () => {
		item.remove();
	});
}

function init(signal: AbortSignal): void {
	const selector = 'a#raw-url, a[data-testid="raw-button"]';
	observe(selector, add, {signal});

	// React reuses the button when navigating between files, so `observe` might not see it again
	const reusedButton = $optional(selector);
	if (reusedButton) {
		add(reusedButton, {signal});
	}
}

void features.add(import.meta.url, {
	include: [
		isSingleHtmlFile,
	],
	exclude: [
		pageDetect.isEnterprise,
	],
	init,
});

/*

Test URLs:

https://github.com/refined-github/sandbox/blob/html/preview-link/public/test.html
https://github.com/CodingTrain/website/blob/4f90eedb9618257d9166241e92e51a7f3f00a08e/code_challenges/PerlinNoiseTerrain_p5.js/index.html

*/
