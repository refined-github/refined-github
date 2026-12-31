<script lang="ts">
	import React from 'dom-chef';
	import {untrack} from 'svelte';
	import type {Attachment} from 'svelte/attachments';

	// eslint-disable-next-line svelte/no-unused-svelte-ignore -- The rule doesn’t see the compiler warning ignored below
	// svelte-ignore custom_element_props_identifier -- No custom element here
	const {as, ...props}: {
		as: (..._props: any[]) => HTMLElement;
		[key: string]: unknown;
	} = $props();

	const mount: Attachment<HTMLElement> = (node) => {
		const element = untrack(() => React.createElement(as, props));
		if (element instanceof DocumentFragment) {
			throw new TypeError('The component must return a single root element');
		}

		node.replaceWith(element);
		return () => element.remove();
	};
</script>
<span {@attach mount}></span>
