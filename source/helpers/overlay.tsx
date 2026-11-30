import './overlay.css';

import React from 'dom-chef';

export default async function showOverlay(content: string | JSX.Element): Promise<void> {
	const overlay = <div className="rgh-overlay">{content}</div>;
	document.body.append(overlay);
	await overlay.animate(
		[
			{scale: 1.1},
			{scale: 1, offset: 0.1},
			{opacity: 1, offset: 0.9},
			{opacity: 0},
		],
		{duration: 2500, fill: 'forwards'},
	).finished;
	overlay.remove();
}
