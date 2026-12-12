import './actions-run-removal.css';

import delegate, {type DelegateEvent} from 'delegate-it';
import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import StopIcon from 'octicons-plain-react/Stop';
import TrashIcon from 'octicons-plain-react/Trash';
import {$, $optional, closestElement, elementExists} from 'select-dom';

import {withTooltipRef} from '../components/tooltip.js';
import features from '../feature-manager.js';
import withMenuOpen from '../github-helpers/with-menu-open.js';
import {has} from '../helpers/css-selectors.js';
import observe from '../helpers/selector-observer.js';

function deleteOrCancelWorkflowRun(event: DelegateEvent<MouseEvent, HTMLButtonElement>): void {
	const actionBar = event.delegateTarget.parentElement!;
	const menuButton = $('button:has(> .octicon-kebab-horizontal)', actionBar);
	void withMenuOpen(menuButton, menu => {
		$('li' + has('.octicon-trash', '.octicon-stop'), menu).click();
	});
}

let canUserManageWorkflows: boolean;

function addCancelOrDeleteButtons(statusIcon: SVGElement): void {
	canUserManageWorkflows ??= elementExists('[data-component="PH_Actions"]');
	if (!canUserManageWorkflows) {
		features.unload(import.meta.url);
		return;
	}

	const workflowRun = closestElement('li', statusIcon);
	const actionBar = $('[class*="ActionBar"]', workflowRun);
	// Classes can be reset if filters change
	Object.assign(actionBar.style, {
		flexDirection: 'column',
		alignItems: 'flex-end',
		justifyContent: 'flex-start',
		gap: '0',
		paddingBottom: getComputedStyle(actionBar).paddingTop,
	});

	const isWorkflowRunCancellable = statusIcon.matches(['.octicon-dot-fill', '[class*="Spinner"]']);
	const newButton = (
		<button
			ref={withTooltipRef({
				label: isWorkflowRunCancellable ? 'Cancel run' : 'Delete workflow run',
				direction: 'e',
			})}
			className="Button Button--iconOnly Button--invisible rgh-actions-run-removal"
			style={{order: '1'}}
			type="button"
		>
			{isWorkflowRunCancellable ? <StopIcon /> : <TrashIcon />}
		</button>
	);

	// Missing on the first run
	const existingButton = $optional('.rgh-actions-run-removal', actionBar);
	if (existingButton) {
		existingButton.replaceWith(newButton);
	} else {
		actionBar.append(newButton);
	}
}

function init(signal: AbortSignal): void {
	observe('section[aria-label^="Workflow runs"] li > div:nth-child(2) svg', addCancelOrDeleteButtons, {signal});
	delegate('.rgh-actions-run-removal', 'click', deleteOrCancelWorkflowRun, {signal});
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isRepositoryActions,
	],
	init,
});

/*

Test URLs

https://github.com/refined-github/refined-github/actions

*/
