export default function portal(node: HTMLElement, getTarget: () => Element): () => void {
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
