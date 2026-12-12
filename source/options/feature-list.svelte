<script lang="ts">
	import {
		$$optional as querySelectorAllOptional,
		closestElement,
	} from 'select-dom';
	import type {Action} from 'svelte/action';

	import {featuresMeta, importedFeatures} from '../feature-data.js';
	import {is} from '../helpers/css-selectors.js';
	import highlightText from '../helpers/highlight-text.js';
	import {brokenFeatures} from '../helpers/hotfix.js';
	import FeatureItem from './feature-item.svelte';

	const searchQuery = new URLSearchParams(location.search).get('q') ?? '';
	let filterText = $state(searchQuery);
	let list = $state<HTMLElement>();
	const keywords = $derived(
		filterText
			.toLowerCase()
			.replaceAll(/\W/g, ' ')
			.split(/\s+/)
			.filter(Boolean),
	);
	// This will attempt to load the hotfixes because we do want an up-to-date options page
	const hotfixesPromise = brokenFeatures.get();

	// Pre-filter valid imported features
	const activeFeatures = featuresMeta.filter(feature =>
		importedFeatures.includes(feature.id)
	);

	$effect(() => {
		// Firefox <140 lacks the Custom Highlight API
		if (!list || !('highlights' in CSS)) {
			return;
		}

		let cleanup: (() => void) | undefined;
		function update(): void {
			cleanup?.();
			cleanup = highlightText(
				'feature-search',
				querySelectorAllOptional(
					':scope .feature-item:not([hidden]) ' + is(
						'.feature-name',
						'.description',
					),
					list,
				),
				keywords,
			);
		}

		update();
		globalThis.addEventListener('rgh:update-count', update);
		return () => {
			globalThis.removeEventListener('rgh:update-count', update);
			cleanup?.();
		};
	});

	$effect(() => {
		const url = new URL(location.href);

		if (filterText) {
			url.searchParams.set('q', filterText);
		} else {
			url.searchParams.delete('q');
		}

		if (url.href !== location.href) {
			history.replaceState(history.state, '', url.href);
		}
	});

	const revealSearch: Action = searchField => {
		if (!searchQuery) {
			return;
		}

		const details = closestElement('details', searchField);
		details.open = true;
	};
</script>

<p>
	<input
		type="text"
		placeholder="Find features"
		spellcheck="false"
		autocomplete="off"
		autocapitalize="off"
		bind:value={filterText}
		use:revealSearch
	>
	<small style:opacity="80%">
		Use the "Identify feature" section below if you can't find what you're
		looking for.
	</small>
</p>

{#await hotfixesPromise then fixes}
	<div class="js-features" bind:this={list}>
		{#each activeFeatures as feature (feature.id)}
			{@const searchText = `${feature.id} ${feature.description}`.toLowerCase()}
			{@const hotfixIssue = fixes.find(([hotfixId]) => hotfixId === feature.id)?.[1]}

			<div
				class="feature-item"
				data-text={searchText}
				hidden={keywords.some(word => !searchText.includes(word))}
			>
				<FeatureItem
					id={feature.id}
					description={feature.description}
					screenshot={feature.screenshot}
					hotfixIssue={hotfixIssue}
				/>
			</div>
		{/each}
	</div>
{/await}

<style>
	.feature-item {
		&:not([hidden]) {
			display: flex;
			align-items: baseline;
			flex-wrap: wrap;
			gap: 0 0.4em;
			padding: 0.5em 0;
		}
		&:nth-child(1 of .feature-item:not([hidden])) {
			padding-top: 0;
		}
	}
</style>
