<script lang="ts">
	import DomChef from '../components/dom-chef.svelte';
	import TabCounter from '../components/extensible-nav-counter.svelte';
	import {selectedId, tabs} from '../components/extensible-nav-store.js';
	import Tooltip from '../components/tooltip.svelte';
</script>

<nav class="rgh-extensible-nav rgh-extensible-nav-hidden">
	<ul>
		{#each $tabs as tab (tab.id)}
			{@const id = `rgh-extensible-nav-${tab.id}`}
			{@const ariaCurrent = tab.id === $selectedId ? 'page' : undefined}
			<!-- Always show label if selected -->
			{@const hasLabel = !tab.demoted || ariaCurrent}
			{@const tooltip = tab.tooltip ?? (hasLabel ? undefined : tab.label)}
			<!-- Keep it demoted even if it has a forced label due to `aria-current` -->
			<li class:demoted={tab.demoted} hidden={tab.removed}>
				<a
					{id}
					href={tab.href}
					data-turbo-frame="repo-content-turbo-frame"
					data-react-nav={tab.reactNav}
					aria-labelledby={tooltip ? `${id}-tooltip` : undefined}
					aria-current={ariaCurrent}
				>
					<span>
						<DomChef as={tab.icon} />
					</span>
					<!-- Don't use [hidden] because Svelte won't render it at all -->
					<span
						class:rgh-extensible-nav-label-hidden={!hasLabel}
						data-content={tab.label}
					>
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
	li.demoted:nth-child(1 of li.demoted) {
		margin-left: 16px;
	}
	nav {
		display: flex;
		justify-content: space-between;
		min-height: var(--base-size-48);
		padding-inline: var(--base-size-16);
		overflow: auto hidden;
		box-shadow: inset 0 -1px 0 var(--borderColor-muted, fuchsia);
	}

	nav.rgh-extensible-nav-hidden {
		display: none;
	}

	ul {
		display: flex;
		align-items: center;
		gap: var(--control-medium-gap);
		list-style: none;
	}

	a {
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
	a::before {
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
	a [data-content]::before {
		content: attr(data-content);
		display: block;
		height: 0;
		font-weight: var(--base-text-weight-semibold);
		visibility: hidden;
	}

	a:hover,
	a:focus-visible {
		color: var(--fgColor-default, fuchsia);
		text-decoration: none;
	}

	@media (pointer: fine) {
		a:hover {
			background: var(--control-transparent-bgColor-hover, fuchsia);
			transition: background 0.12s ease-out;
		}
	}

	a[aria-current]:not([aria-current='false']) {
		color: var(--fgColor-default, fuchsia);
		font-weight: var(--base-text-weight-semibold);
	}

	a[aria-current]:not([aria-current='false'])::after {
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

	a > span:first-child {
		margin: 0;
		color: var(--fgColor-muted, fuchsia);
		fill: var(--fgColor-muted, fuchsia);
	}

	.rgh-extensible-nav-label-hidden {
		display: none;
	}
</style>
