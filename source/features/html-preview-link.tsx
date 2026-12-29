import {onAbort} from 'abort-utils';
import cx from 'clsx';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$optional, elementExists} from 'select-dom';

import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import {getRepo} from '../github-helpers/index.js';
import observe from '../helpers/selector-observer.js';

const isSingleHtmlFile = (): boolean => pageDetect.isSingleFile() && /\.html?$/.test(location.pathname);

async function isPublic(): Promise<boolean> {
	// The repo must be part of the query because API calls are cached
	const repo = await api.v3('/repos/' + getRepo()!.nameWithOwner, {
		// Private repos return 404 without a token. Other errors should be logged
		ignoreHttpStatus: 404,
	});
	return repo.ok && !repo.private;
}

async function add(rawButton: HTMLAnchorElement, {signal}: SignalAsOptions): Promise<void> {
	// The preview service can't access private repos
	if (!await isPublic() || signal!.aborted) {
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

	// The next file might not be an HTML file, or even be in a private repo
	onAbort(signal, () => {
		item.remove();
	});
}

async function init(signal: AbortSignal): Promise<void> {
	const selector = 'a#raw-url, a[data-testid="raw-button"]';
	observe(selector, add, {signal});

	// React reuses the button when navigating between files, so `observe` might not see it again
	const reusedButton = $optional(selector);
	if (reusedButton) {
		await add(reusedButton, {signal});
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
