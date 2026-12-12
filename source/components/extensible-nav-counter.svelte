<script lang="ts">
	import type {Readable} from 'svelte/store';

	import abbreviateNumber from '../helpers/abbreviate-number.js';

	const {counter}: {counter?: Readable<number | string | undefined>} = $props();
</script>

{#if $counter !== undefined}
	<span class="rgh-extensible-nav-counter">{
		typeof $counter === 'number' ? abbreviateNumber($counter) : $counter
	}</span>
{/if}
<style>
	span.rgh-extensible-nav-counter {
		display: inline-block;
		min-width: var(--base-size-20);
		margin: 0;
		padding: 0 var(--base-size-6);
		border: var(--borderWidth-thin) solid
			var(--counter-borderColor, transparent);
		border-radius: 2em;
		background-color: var(--bgColor-neutral-muted, fuchsia);
		color: var(--fgColor-default, fuchsia);
		font-size: var(--text-body-size-small);
		font-weight: var(--base-text-weight-medium);
		line-height: calc(var(--base-size-20) - var(--borderWidth-thin) * 2);
		text-align: center;

		&:empty {
			display: none;
		}
	}
</style>
