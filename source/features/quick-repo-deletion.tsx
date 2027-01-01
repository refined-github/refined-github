import delegate, {type DelegateEvent} from 'delegate-it';
import React from 'dom-chef';
import elementReady from 'element-ready';
import * as pageDetect from 'github-url-detection';
import TrashIcon from 'octicons-plain-react/Trash';
import {$, $optional} from 'select-dom';
import {setFieldText} from 'text-field-edit';

import addTooltip, {withTooltipRef} from '../components/tooltip.js';
import features from '../feature-manager.js';
import api from '../github-helpers/api.js';
import {userIsAdmin} from '../github-helpers/get-user-permission.js';
import {expectTokenScope} from '../github-helpers/github-token.js';
import {altKey} from '../github-helpers/hotkey.js';
import {buildRepoUrl, getForkedRepo, getRepo} from '../github-helpers/index.js';
import addNotice from '../github-helpers/notice-bar.js';
import showToast from '../github-helpers/toast.js';
import observe from '../helpers/selector-observer.js';
import type {FeatureInitResult} from '../types.js';

const tooltip = {label: 'Instant deletion via', shortcut: altKey + ' click'} as const;
const buttonHashSelector = '#dialog-show-repo-delete-menu-dialog';

// Only if the repository hasn't been starred
async function isRepoUnpopular(): Promise<boolean> {
	const counter = await elementReady('[data-testid="star-button"] [data-component="CounterLabel"]');
	return counter!.textContent === '0';
}

async function deleteRepository(): Promise<void> {
	const {nameWithOwner} = getRepo()!;
	await expectTokenScope('delete_repo');
	await api.v3('/repos/' + nameWithOwner, {
		method: 'DELETE',
		responseFormat: 'text',
	});
}

async function modifyUiAfterSuccessfulDeletion(): Promise<void> {
	const {nameWithOwner, owner} = getRepo()!;
	const forkSource = '/' + getForkedRepo()!;
	const restoreUrl = pageDetect.isOrganizationRepo()
		? `/organizations/${owner}/settings/deleted_repositories`
		: '/settings/deleted_repositories';
	// Organization repo lists ignore `type=fork`, so use the query of their native "Forks" filter
	const otherForksUrl = pageDetect.isOrganizationRepo()
		? `/orgs/${owner}/repositories?q=mirror%3Afalse+fork%3Atrue+archived%3Afalse`
		: `/${owner}?tab=repositories&type=fork`;

	await addNotice(
		<>
			<TrashIcon />
			<span>
				Repository <strong>{nameWithOwner}</strong> deleted. <a href={restoreUrl}>Restore it</a>,{' '}
				<a href={forkSource}>visit the source repo</a>, or see <a href={otherForksUrl}>your other forks.</a>
			</span>
		</>,
		{action: false},
	);
	$('.application-main').remove();
}

async function handleAltClick(event: DelegateEvent<MouseEvent, HTMLElement>): Promise<void> {
	if (!event.altKey) {
		return;
	}

	event.preventDefault();

	// Can't really prevent default, so we must close the dialog if we're on the repo settings page
	// https://github.com/refined-github/refined-github/pull/7866#issuecomment-2396270060
	$optional<HTMLDialogElement>('#' + event.delegateTarget.getAttribute('data-show-dialog-id')!)?.close();

	const {nameWithOwner} = getRepo()!;
	if (!confirm(`⚠️${nameWithOwner}⚠️ will be deleted. Are you sure?`)) {
		return;
	}

	await showToast(deleteRepository, {
		message: 'Deleting repo…',
		doneMessage: 'Repo deleted',
	});

	await modifyUiAfterSuccessfulDeletion();
}

function addShortcutTooltip(button: HTMLElement): void {
	addTooltip(tooltip, button);
}

function addButton(header: HTMLElement): void {
	header.prepend(
		<li>
			<a
				href={buildRepoUrl('settings', buttonHashSelector)}
				className="btn btn-sm btn-danger rgh-quick-repo-deletion"
				ref={withTooltipRef(tooltip)}
			>
				<TrashIcon className="mr-2 tmp-mr-2" />
				Delete fork
			</a>
		</li>,
	);
}

function autoFill(field: HTMLInputElement): void {
	setFieldText(field, getRepo()!.nameWithOwner);
}

function autoOpenModal(signal: AbortSignal): void {
	$(buttonHashSelector).click();
	observe('.js-repo-delete-proceed-confirmation', autoFill, {signal});
}

async function initRepoRoot(signal: AbortSignal): Promise<FeatureInitResult> {
	observe('[data-testid="repo-header-actions"]', addButton, {signal});
	delegate('.rgh-quick-repo-deletion', 'click', handleAltClick, {signal});
}

async function initRepoSettings(signal: AbortSignal): Promise<FeatureInitResult> {
	delegate(buttonHashSelector, 'click', handleAltClick, {signal});
	observe(buttonHashSelector, addShortcutTooltip, {signal});
}

void features.add(import.meta.url, {
	asLongAs: [
		pageDetect.isRepoRoot,
		pageDetect.isForkedRepo,
		userIsAdmin,
		isRepoUnpopular,
	],
	init: initRepoRoot,
}, {
	include: [
		pageDetect.isRepoSettings,
	],
	init: initRepoSettings,
}, {
	include: [
		() => location.hash === buttonHashSelector,
	],
	awaitDomReady: true, // The expected element is towards the bottom of the page
	init: autoOpenModal,
});

/*

Test URLs:

1. Fork a repo, like https://github.com/left-pad/left-pad
2. Star it to see if the "Delete fork" button disappears
3. Click "Delete fork"
4. The confirmation dialog should appear
5. On the last step, the repo name field should be auto-filled

*/
