import React from 'dom-chef';
import * as pageDetect from 'github-url-detection';
import {$} from 'select-dom';

import features from '../feature-manager.js';
import {wrap} from '../helpers/dom-utils.js';
import observe from '../helpers/selector-observer.js';

function linkify(reactor: Element): void {
	const username = $('[class^="ReactorLogin"]', reactor).textContent.trim();
	wrap(reactor, <a href={'/' + username} className="ActionListItem" style={{textDecoration: 'none'}} />);
}

function init(): void {
	observe('li[class^="Reactor"]', linkify);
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
