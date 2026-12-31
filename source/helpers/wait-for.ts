import delay from './delay.js';

export default async function waitFor(condition: () => any): Promise<void> {
	while (!condition()) {
		// eslint-disable-next-line no-await-in-loop -- Polling
		await delay(10);
	}
}
