import {lastElementOptional} from 'select-dom';

function getTarget(): Element {
	// Align tooltip behavior with native
	// https://github.com/refined-github/refined-github/pull/9668
	return lastElementOptional([
		'#js-repo-pjax-container',
		'#js-pjax-container',
		'#repo-content-turbo-frame',
		'#repo-content-pjax-container',
		'[data-turbo-body]', // User profile
	]) ?? document.body; // Some layouts have none of these, https://github.com/refined-github/refined-github/issues/10383
}

export default function portal(node: HTMLElement): () => void {
	function move(): void {
		if (!node.isConnected) {
			// This is a requirement for `tool-tip`
			// https://github.com/refined-github/refined-github/pull/9668
			throw new Error('The element was not added to the document in time');
		}

		getTarget().append(node);
	}

	if (node.isConnected) {
		move();
	} else {
		queueMicrotask(move);
	}

	return () => {
		node.remove();
	};
}
