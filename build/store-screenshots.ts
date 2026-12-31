// Renders the store screenshots into artifacts/store-screenshots
// Instructions: .agents/skills/store-screenshots/SKILL.md
import {execFileSync} from 'node:child_process';
import {mkdirSync, rmSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

import {getFeaturesMeta} from './readme-parser.js';

const targets = {
	'chrome-firefox': '1280,800',
	mac: '2560,1600',
	iphone: '1206,2622',
	'iphone-duo-outer': '1398,2034',
	'iphone-duo-inner': '2007,2853',
	ipad: '2064,2752',
};

// In upload order. Chrome only takes the first 5
const scenes = [
	'features',
	'whitespace',
	'reactions',
	'restore-file',
	'useful-not-found',
	'unread-anywhere',
	'closing-remarks',
];

// `unread-anywhere` is disabled on screens narrower than 500px
const smallTargets = new Set(['iphone', 'iphone-duo-outer']);

const features = getFeaturesMeta().map(({id}) => id);
const page = pathToFileURL('build/store-screenshots.html').href;
rmSync('artifacts/store-screenshots', {recursive: true, force: true});

for (const [target, size] of Object.entries(targets)) {
	const directory = 'artifacts/store-screenshots/' + target;
	mkdirSync(directory, {recursive: true});
	const supported = scenes.filter(scene => !(scene === 'unread-anywhere' && smallTargets.has(target)));

	for (const [index, scene] of supported.entries()) {
		const query = new URLSearchParams({scene, target});
		if (scene === 'features') {
			query.set('features', features.join(','));
		}

		const path = `${directory}/${index + 1}-${scene}.png`;
		execFileSync('bunx', [
			'playwright@1.63.0',
			'screenshot',
			'--viewport-size=' + size,
			`${page}?${query.toString()}`,
			path,
		], {stdio: ['ignore', 'ignore', 'inherit']});
		console.log(path);
	}
}
