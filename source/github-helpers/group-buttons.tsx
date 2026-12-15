import React from 'dom-chef';
import {$, closestElementOptional} from 'select-dom';

import {wrapAll} from '../helpers/dom-utils.js';

// Wrap a list of elements with `rgh-btn-group` + ensure each has `rgh-btn-group-item`
export function groupButtons(buttons: Element[], ...classes: string[]): HTMLElement {
	// Ensure every button has this class
	for (let button of buttons) {
		if (!button.matches('button, .btn')) {
			button.classList.add('rgh-btn-group-parent');
			button = $('.btn', button);
		}

		button.classList.add('rgh-btn-group-item');
	}

	// They may already be part of a group
	let group = closestElementOptional('.rgh-btn-group', buttons[0]);

	// If it doesn't exist, wrap them in a new group
	if (!group) {
		group = <div className="rgh-btn-group" />;
		wrapAll(group, ...buttons);
	}

	group.classList.add(...classes);

	return group;
}

// Find immediate `.btn` siblings of `button` and wrap them with groupButtons
export function groupSiblings(button: Element): Element {
	const siblings = [button];
	let previous = button.previousElementSibling;
	while (previous?.classList.contains('btn')) {
		siblings.unshift(previous);
		previous = previous.previousElementSibling;
	}

	let next = button.nextElementSibling;
	while (next?.classList.contains('btn')) {
		siblings.push(next);
		next = next.nextElementSibling;
	}

	return groupButtons(siblings);
}
