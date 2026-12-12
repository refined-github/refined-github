import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$} from 'select-dom';

import features from '../feature-manager.js';
import {wrap} from '../helpers/dom-utils.js';
import observe from '../helpers/selector-observer.js';

function linkify(reactorList: HTMLElement): void {
	reactorList.classList.add('p-1', 'tmp-1');
	reactorList.style.gap = '0';
	for (const reactor of reactorList.children) {
		const username = $('[class^="ReactorLogin"]', reactor).textContent.trim();
		wrap(reactor, <a href={'/' + username} className="ActionListItem p-1 tmp-1" style={{textDecoration: 'none'}} />);
	}
}

function init(): void {
	observe('ul[class^="ReactorList"]', linkify);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isIssue,
	],
	init,
});

/*

Test URLs:

https://togithub.com/refined-github/refined-github/issues/1469

*/
