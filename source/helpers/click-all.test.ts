import type {DelegateEvent} from 'delegate-it';
import {$$} from 'select-dom';
import {beforeEach, expect, test, vi} from 'vitest';

import clickAll from './click-all.js';

beforeEach(() => {
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

function createAltClickEvent(
	delegateTarget: HTMLElement,
	{altKey = true, isTrusted = true} = {},
): DelegateEvent<MouseEvent, HTMLElement> {
	return {
		altKey,
		isTrusted,
		delegateTarget,
	} as unknown as DelegateEvent<MouseEvent, HTMLElement>;
}

test('clickAll clicks every other matching element', () => {
	document.body.innerHTML = `
		<div>
			<button class="toggle" aria-pressed="true"></button>
			<button class="toggle"></button>
			<button class="toggle"></button>
		</div>
	`;

	const buttons = $$('button');
	const clicks = buttons.map(button => vi.spyOn(button, 'click'));
	const handler = clickAll(() => 'button.toggle:not([aria-pressed="true"])');

	handler(createAltClickEvent(buttons[0]));

	expect(clicks[0]).not.toHaveBeenCalled();
	expect(clicks[1]).toHaveBeenCalledTimes(1);
	expect(clicks[2]).toHaveBeenCalledTimes(1);
});

test('clickAll does not throw when no elements match the selector', () => {
	document.body.innerHTML = `
		<div>
			<button class="toggle" aria-pressed="true"></button>
			<button class="toggle" aria-pressed="true"></button>
		</div>
	`;

	const buttons = $$('button');
	const clicks = buttons.map(button => vi.spyOn(button, 'click'));
	const handler = clickAll(() => 'button.toggle:not([aria-pressed="true"])');

	expect(() => {
		handler(createAltClickEvent(buttons[1]));
	}).not.toThrow();

	expect(clicks[0]).not.toHaveBeenCalled();
	expect(clicks[1]).not.toHaveBeenCalled();
});

test('clickAll ignores clicks without altKey or untrusted clicks', () => {
	document.body.innerHTML = `
		<div>
			<button class="toggle"></button>
			<button class="toggle"></button>
		</div>
	`;

	const buttons = $$('button');
	const clicks = buttons.map(button => vi.spyOn(button, 'click'));
	const handler = clickAll('button.toggle');

	handler(createAltClickEvent(buttons[0], {altKey: false, isTrusted: true}));
	handler(createAltClickEvent(buttons[0], {altKey: true, isTrusted: false}));

	expect(clicks[0]).not.toHaveBeenCalled();
	expect(clicks[1]).not.toHaveBeenCalled();
});
