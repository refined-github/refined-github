/* This feature is documented at https://github.com/refined-github/refined-github/wiki/Customization */

import './release-assets.css';

import cx from 'clsx';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {abbreviateNumber} from 'js-abbreviation-number';
import DownloadIcon from 'octicons-plain-react/Download';
import {$, $$, $optional, closestElement, closestElementOptional} from 'select-dom';
import {messageRuntime} from 'webext-msg';

import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import {assertNodeContent, getClasses} from '../helpers/dom-utils.js';
import isAssetForSystem from '../helpers/is-asset-for-system.js';
import {createHeatIndexFunction} from '../helpers/math.js';
import observe from '../helpers/selector-observer.js';
import GetReleaseDownloadCount from './release-assets.gql';

async function getAssetsForTag(tag: string): Promise<Record<string, number>> {
	type Asset = {
		name: string;
		downloadCount: number;
	};
	const {repository} = await api.v4(GetReleaseDownloadCount, {variables: {tag}});
	const assets: Asset[] = repository.release.releaseAssets.nodes;
	return Object.fromEntries(assets.map(({name, downloadCount}) => [name, downloadCount]));
}

async function addCounts(assetsList: HTMLElement): Promise<void> {
	// Both pages have .Box but in the list .Box doesn't include the tag
	const container = closestElementOptional('section', assetsList) // Single-release page
		?? closestElement('.Box:not(.Box--condensed)', assetsList); // Releases list, excludes the assets list’s own .Box

	// .octicon-code required by visit-tag feature
	const releaseName = $(['.octicon-tag ~ span', '.octicon-code ~ span'], container)
		.textContent
		.trim();

	const assets = await getAssetsForTag(releaseName);

	const calculateHeatIndex = createHeatIndexFunction(Object.values(assets));
	for (const assetLink of $$('.octicon-package ~ a', assetsList)) {
		// Match the asset in the DOM to the asset in the API response
		const downloadCount = assets[assetLink.pathname.split('/').pop()!] ?? 0;

		// Avoid overflow/overlap
		const row = closestElement('.Box-row', assetLink);
		row.classList.add('flex-wrap');

		// Re-align the asset size
		const assetSize = $(
			':scope > .flex-justify-end > span:has(+ span relative-time)',
			row,
		);
		assertNodeContent(assetSize.firstChild, /^\d+(?:\.\d+)? \w{2,5}$/);

		assetSize.classList.replace('text-sm-left', 'text-md-right');

		const classes = getClasses(assetSize);
		if (downloadCount === 0) {
			// Don't show, but preserve space/column
			classes.add('v-hidden');
		}

		// Add class to parent in order to define "columns"
		assetSize.parentElement!.classList.add('rgh-release-assets', 'gap-4');

		const widget = (
			<span className={cx(getClasses(assetSize))}>
				<span
					className="d-inline-block text-right"
					title={String(downloadCount) + ' downloads'}
					data-rgh-heat={calculateHeatIndex(downloadCount)}
				>
					{abbreviateNumber(downloadCount)} <DownloadIcon />
				</span>
			</span>
		);

		const nativeCount = $optional('span:has(> [aria-label="Downloads"])', assetSize.parentElement!);
		// The native counter doesn't have heat colors, so we replace it anyway.
		// https://github.com/refined-github/refined-github/issues/9769#issuecomment-4857658434
		if (nativeCount) {
			nativeCount.replaceWith(widget);
		} else {
			// GitHub omits the native counter for assets without downloads. Insert the widget where the counter would be: after the digest and before the size
			assetSize.before(widget);
		}

		// Unset all margin we added `gap` like sane people.
		// Unset via JS because we can't override utility classes.
		for (const column of assetSize.parentElement!.children) {
			(column as HTMLElement).style.setProperty('margin', '0', 'important');
		}
	}
}

async function highlightAssets(assetsList: HTMLElement): Promise<void> {
	const platform = await messageRuntime<chrome.runtime.PlatformInfo>({getPlatformInfo: true});
	for (const assetLink of $$('.octicon-package ~ a', assetsList)) {
		closestElement('.Box-row', assetLink).classList.toggle(
			'rgh-release-asset-match',
			isAssetForSystem(assetLink.pathname.split('/').pop()!, platform),
		);
	}
}

const assetsListSelector = '.Box-footer .Box--condensed:has(.octicon-package)';

function initHighlight(signal: AbortSignal): void {
	observe(assetsListSelector, highlightAssets, {signal});
}

function initCounts(signal: AbortSignal): void {
	observe(assetsListSelector, addCounts, {signal});
}

const include = [
	pageDetect.isReleasesOrTags,
	pageDetect.isSingleReleaseOrTag,
];

void features.add(import.meta.url, {
	include,
	init: initHighlight,
}, {
	include,
	requiresToken: true,
	init: initCounts,
});

/*

Test URLs

- One release: https://github.com/refined-github/sandbox/releases/tag/v1.0.0
- List of releases: https://github.com/cli/cli/releases
- Lots of assets: https://github.com/notepad-plus-plus/notepad-plus-plus/releases
- Assets for many systems: https://github.com/PowerShell/PowerShell/releases/tag/v7.6.3
- Assets without hashes: https://github.com/NateShoffner/Disable-Nvidia-Telemetry/releases/tag/1.1

*/
