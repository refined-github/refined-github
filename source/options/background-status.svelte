<script lang="ts">
	import {messageRuntime} from 'webext-msg';

	import delay from '../helpers/delay.js';

	const ping = Promise.race([
		// eslint-disable-next-line unicorn/prefer-await -- Not in an async context
		messageRuntime({ping: true}).catch(() => undefined),
		delay(500),
	]);
</script>

{#await ping then response}
	{#if response !== 'pong'}
		<p class="error-banner">
			It seems that the background page failed to load. This breaks some
			features. Please <a
				href="https://github.com/refined-github/refined-github/issues/new?template=1_bug_report.yml"
			>report it</a>.
		</p>
	{/if}
{/await}
