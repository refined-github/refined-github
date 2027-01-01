import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';

import features from '../feature-manager.js';
import {isRefinedGitHubYoloRepo} from '../github-helpers/index.js';
import {is} from '../helpers/css-selectors.js';
import {createRghIssueLink, getFeatureUrl} from '../helpers/rgh-links.js';
import observe from '../helpers/selector-observer.js';
import type {FeatureId} from '../types.js';

function linkifyIssue(issueCell: HTMLElement): void {
	// Linkify with hovercards
	issueCell.replaceChildren(createRghIssueLink(issueCell.textContent));
}

function linkifyFeature(issueCell: HTMLElement): void {
	const url = getFeatureUrl(issueCell.textContent as FeatureId);
	issueCell.replaceChildren(
		<code>
			<a className="d-inline-block" href={url}>
				{issueCell.firstChild}
			</a>
		</code>,
	);
}

function init(signal: AbortSignal): void {
	observe(
		is(
			'.js-csv-data', // Old selector
			'.react-csv-row',
		) + ' td:nth-child(2)',
		linkifyFeature,
		{signal},
	);
	observe(
		is(
			'.js-csv-data', // Old selector
			'.react-csv-row',
		) + ' td:nth-child(3)',
		linkifyIssue,
		{signal},
	);
}

void features.add(import.meta.url, {
	asLongAs: [
		isRefinedGitHubYoloRepo,
		pageDetect.isSingleFile,
		() => location.pathname.endsWith('broken-features.csv'),
	],
	init,
});

/*

Test URLs:

https://github.com/refined-github/yolo/blob/main/broken-features.csv

*/
