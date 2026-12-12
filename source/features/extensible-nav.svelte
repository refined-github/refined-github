<script lang="ts">
	import DomChef from '../components/dom-chef.svelte';
	import TabCounter from '../components/extensible-nav-counter.svelte';
	import {selectedId, tabs} from '../components/extensible-nav-store.js';
	import Tooltip from '../components/tooltip.svelte';
</script>

<nav class="UnderlineNav rgh-extensible-nav d-none px-4">
	<ul class="UnderlineNav-body">
		{#each $tabs as tab (tab.id)}
			{@const id = `rgh-extensible-nav-${tab.id}`}
			{@const isSelected = tab.id === $selectedId}
			<!-- Always show label if selected -->
			{@const hasLabel = !tab.demoted || isSelected}
			{@const tooltip = tab.tooltip ?? (hasLabel ? undefined : tab.label)}
			<!-- Keep it demoted even if it has a forced label due to `isSelected` -->
			<li class:demoted={tab.demoted} hidden={tab.removed}>
				<a
					{id}
					href={tab.href}
					class="UnderlineNav-item"
					data-turbo-frame="repo-content-turbo-frame"
					data-react-nav={tab.reactNav}
					aria-labelledby={tooltip ? `${id}-tooltip` : undefined}
					class:selected={isSelected}
				>
					<span class="UnderlineNav-octicon">
						<DomChef as={tab.icon} />
					</span>
					<!-- Don't use [hidden] because Svelte won't render it at all -->
					<span class:d-none={!hasLabel} data-content={tab.label}>
						{tab.label}
					</span>
					<TabCounter counter={tab.counter} />
				</a>
				{#if tooltip}
					<Tooltip
						id="{id}-tooltip"
						htmlFor={id}
						label={typeof tab.demoted === 'string' ? `${tab.label}: ${tab.demoted}` : tooltip}
					/>
				{/if}
			</li>
		{/each}
	</ul>
</nav>
<style>
	a {
		min-height: 1lh;
		gap: 8px;
	}
	.demoted:nth-child(1 of .demoted) {
		margin-left: 16px;
	}
	/* GitHub's newer Primer stylesheet no longer includes the base `UnderlineNav` and `Counter` styles. Restored here, scoped to the feature (same rules as @primer/css 21) */
	nav.rgh-extensible-nav {
		display: flex;
		justify-content: space-between;
		min-height: var(--base-size-48);
		overflow: auto hidden;
		box-shadow: inset 0 -1px 0 var(--borderColor-muted, fuchsia);
	}

	.UnderlineNav-body {
		display: flex;
		align-items: center;
		gap: var(--control-medium-gap);
		list-style: none;
	}

	.UnderlineNav-item {
		position: relative;
		display: flex;
		align-items: center;
		padding: 0 var(--control-medium-paddingInline-condensed);
		border-radius: var(--borderRadius-medium);
		color: var(--fgColor-default, fuchsia);
		font-size: var(--text-body-size-medium);
		line-height: 30px;
		text-align: center;
		white-space: nowrap;
		cursor: pointer;
	}

	/* Larger hit area */
	.UnderlineNav-item::before {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 100%;
		height: 100%;
		min-height: 48px;
		translate: -50% -50%;
	}

	/* Reserve the width of the bold label so the tab doesn't resize when selected */
	.UnderlineNav-item [data-content]::before {
		content: attr(data-content);
		display: block;
		height: 0;
		font-weight: var(--base-text-weight-semibold);
		visibility: hidden;
	}

	.UnderlineNav-item:hover,
	.UnderlineNav-item:focus-visible {
		color: var(--fgColor-default, fuchsia);
		text-decoration: none;
	}

	@media (pointer: fine) {
		.UnderlineNav-item:hover {
			background: var(--control-transparent-bgColor-hover, fuchsia);
			transition: background 0.12s ease-out;
		}
	}

	.UnderlineNav-item.selected,
	.UnderlineNav-item[aria-current]:not([aria-current='false']) {
		color: var(--fgColor-default, fuchsia);
		font-weight: var(--base-text-weight-semibold);
	}

	.UnderlineNav-item.selected::after,
	.UnderlineNav-item[aria-current]:not([aria-current='false'])::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: calc(50% - var(--base-size-24));
		z-index: 1;
		width: 100%;
		height: 2px;
		border-radius: var(--borderRadius-medium);
		background: var(--underlineNav-borderColor-active, fuchsia);
		transform: none !important;
	}

	.UnderlineNav-octicon {
		margin: 0;
		color: var(--fgColor-muted, fuchsia);
		fill: var(--fgColor-muted, fuchsia);
	}
</style>
