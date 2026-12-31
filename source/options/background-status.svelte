<script lang="ts">
	import {messageRuntime} from 'webext-msg';

	import delay from '../helpers/delay.js';

	const ping = Promise.race([
		// eslint-disable-next-line unicorn/prefer-await -- Readability
		messageRuntime({ping: true}).catch(() => undefined),
		delay(500),
	]);

	async function getError(): Promise<string | undefined> {
		const {backgroundError} = await chrome.storage.session.get<
			{backgroundError?: string}
		>('backgroundError');
		return backgroundError;
	}
</script>

{#await Promise.all([ping, getError()]) then [response, error]}
	<!-- Firefox’s background page might still respond despite the error -->
	{#if response !== 'pong' || error}
		<p class="error-banner">
			It seems that the background page failed to load. This breaks some
			features. Please <a
				href="https://github.com/refined-github/refined-github/issues/new?template=1_bug_report.yml"
			>report it</a>.
			{#if error}<br><code>{error}</code>{/if}
		</p>
	{/if}
{/await}
