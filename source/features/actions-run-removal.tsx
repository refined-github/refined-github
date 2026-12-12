import './actions-run-removal.css';

import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import SquareCircleIcon from 'octicons-plain-react/SquareCircle';
import StopIcon from 'octicons-plain-react/Stop';
import TrashIcon from 'octicons-plain-react/Trash';
import {$, $optional, closestElement, elementExists} from 'select-dom';

import {withTooltipRef} from '../components/tooltip.js';
import features from '../feature-manager.js';
import withMenuOpen from '../github-helpers/with-menu-open.js';
import {has} from '../helpers/css-selectors.js';
import observe from '../helpers/selector-observer.js';

// TODO [2027-05-27]: Drop
function addQuickButtonsLegacy(contextMenuIcon: HTMLElement): void {
	const contextMenuDetails = closestElement('details', contextMenuIcon);

	// It might be missing if the user has no write access to this repo
	const menuItem = $optional([
		'form[action$="/cancel"]',
		'li:has(> button[data-show-dialog-id^="delete-workflow-run"])',
	], contextMenuDetails)?.cloneNode(true) as HTMLElement;
	if (!menuItem) {
		features.unload(import.meta.url);
		return;
	}

	const button = $('button', menuItem);
	button.ariaLabel = button.textContent.trim();
	button.replaceChildren(menuItem.tagName === 'FORM' ? <SquareCircleIcon /> : <TrashIcon />);
	button.classList = 'timeline-comment-action color-fg-muted btn-link rgh-actions-run-removal p-1';
	$('summary', contextMenuDetails).classList.add('p-1');
	const rightControlsContainer = contextMenuDetails.parentElement!;
	// Prepending so that the cloned dialog opens instead of the one inside the menu, as it is hidden when the menu is closed
	rightControlsContainer.classList.add('d-flex', 'flex-column-reverse', 'mt-n2', 'mb-n2');
	rightControlsContainer.prepend(menuItem);
}

let canUserManageWorkflows: boolean;

function addQuickButtons(statusIcon: SVGElement): void {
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

	const isWorkflowRunStoppable = statusIcon.matches(['.octicon-dot-fill', '[class*="Spinner"]']);
	const button = (
		<button
			ref={withTooltipRef({
				label: isWorkflowRunStoppable ? 'Stop workflow run' : 'Delete workflow run',
				direction: 'e',
			})}
			className="Button Button--iconOnly Button--invisible rgh-actions-run-removal"
			style={{order: '1'}}
			type="button"
			onClick={() => {
				// Menu button can be re-rendered if filters change
				const menuButton = $('button:has(> .octicon-kebab-horizontal)', workflowRun);
				void withMenuOpen(menuButton, menu => {
					$('li' + has('.octicon-trash', '.octicon-stop'), menu).click();
				});
			}}
		>
			{isWorkflowRunStoppable ? <StopIcon /> : <TrashIcon />}
		</button>
	);

	// Missing on the first run
	const currentButton = $optional('.rgh-actions-run-removal', actionBar);
	if (currentButton) {
		currentButton.replaceWith(button);
	} else {
		actionBar.append(button);
	}
}

function init(signal: AbortSignal): void {
	observe('#partial-actions-workflow-runs .Box-row details .octicon-kebab-horizontal', addQuickButtonsLegacy, {signal});
	observe('section[aria-label^="Workflow runs"] li > div:nth-child(2) svg', addQuickButtons, {signal});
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
