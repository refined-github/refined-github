// Renders the store screenshots into artifacts/store-screenshots
// Once: bunx playwright@1.63.0 install chromium
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const targets = {
	'chrome-firefox': '1280,800',
	mac: '2560,1600',
	iphone: '1206,2622',
	ipad: '2064,2752',
};
const scenes = ['whitespace', 'reactions', 'activity-filter', 'linkify-code', 'closing-remarks'];
const page = new URL('store-screenshots.html', import.meta.url).href;

for (const [target, size] of Object.entries(targets)) {
	const directory = fileURLToPath(new URL(`../artifacts/store-screenshots/${target}/`, import.meta.url));
	mkdirSync(directory, {recursive: true});

	for (const [index, scene] of scenes.entries()) {
		execFileSync('bunx', [
			'playwright@1.63.0',
			'screenshot',
			'--viewport-size=' + size,
			`${page}?scene=${scene}&target=${target}`,
			`${directory}${index + 1}-${scene}.png`,
		], {stdio: 'inherit'});
	}
}
