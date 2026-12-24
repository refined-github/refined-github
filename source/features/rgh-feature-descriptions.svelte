<script lang="ts">
	import delegate, {type DelegateEvent} from 'delegate-it';
	import * as pageDetect from 'github-url-detection';
	import CopyIcon from 'octicons-plain-react/Copy';

	import DisabledFeatureBanner from '../components/disabled-feature-banner.svelte';
	import DomChef from '../components/dom-chef.svelte';
	import RelatedIssuesCount from '../components/related-issues-count.svelte';
	import RelatedIssuesList from '../components/related-issues-list.svelte';
	import urlStore from '../components/url.js';
	import {
		featuresMeta,
		getNewFeatureName,
		getOldFeatureNames,
	} from '../feature-data.js';
	import {buildRepoUrl} from '../github-helpers/index.js';
	import {isFeaturePrivate} from '../helpers/feature-utils.js';

	const isReportingBug = pageDetect.isNewIssue();
	// Nothing precedes the links on the bug report form
	const separator = isReportingBug ? '' : '•';

	// The title field overrides the URL parameter once the user edits it
	let typedTitle = $state<string>();

	function updateTitle(event: DelegateEvent<Event, HTMLInputElement>): void {
		typedTitle = event.delegateTarget.value;
	}

	$effect(() => {
		if (!isReportingBug) {
			return;
		}

		const controller = new AbortController();
		delegate('input[aria-label="Add a title"]', 'input', updateTitle, {
			signal: controller.signal,
		});
		return () => {
			controller.abort();
		};
	});

	const idFromUrl = $derived.by(() => {
		if (isReportingBug) {
			const title = typedTitle ?? $urlStore.searchParams.get('title') ?? '';
			return /^`(?<id>[^`]+)`/.exec(title)?.groups?.id ?? undefined;
		}

		// The component stays mounted across React navigations, even outside the `features` folder
		return /\/source\/features\/(?<id>[^/]+)\.(?:tsx|css|svelte)$/.exec(
			$urlStore.pathname,
		)
			?.groups?.id ?? undefined;
		// eslint-disable-next-line no-undef -- Global type
	}) as FeatureId | undefined;

	const id = $derived.by(() => {
		const latestId = idFromUrl
			? getNewFeatureName(idFromUrl) ?? idFromUrl
			: undefined;
		const meta = featuresMeta.find(f => f.id === latestId);
		return meta?.id ?? latestId;
	});

	const meta = $derived(featuresMeta.find(f => f.id === id));

	const wasFeatureRemoved = $derived(!meta && id && !isFeaturePrivate(id));

	const pathname = $derived(
		isReportingBug
			// Use .css so that it links to the .tsx file
			? buildRepoUrl('blob', 'main', 'source', 'features', `${id}.css`)
			: $urlStore.pathname,
	);
	const isCss = $derived(pathname.endsWith('.css'));

	const description = $derived(
		meta
			? meta.description
				+ (meta.cssOnly ? ' This feature is CSS-only and cannot be disabled.' : '')
			: id && isFeaturePrivate(id)
			? 'This feature applies only to "Refined GitHub" repositories and cannot be disabled.'
			: undefined,
	);

	const oldNames = $derived(id ? getOldFeatureNames(id) : []);

	const newIssueUrl = $derived.by(() => {
		const url = new URL(
			'https://github.com/refined-github/refined-github/issues/new',
		);
		url.searchParams.set('template', '1_bug_report.yml');
		url.searchParams.set('title', `\`${id}\`  `); // Trailing double-space to avoid triggering datalist autocomplete
		url.searchParams.set('labels', 'bug, help wanted');
		return url;
	});
</script>

{#snippet featureLink(href: string, label: string)}
	<a data-turbo-frame="repo-content-turbo-frame" {href}>{label}</a>
{/snippet}

{#if id}
	<!-- Block and width classes required to avoid margin collapse -->
	<div
		class="Box mb-3 tmp-mb-3 d-inline-block width-full rgh-feature-description"
	>
		<div class="Box-row d-flex gap-3 flex-wrap">
			<div class="rgh-feature-description d-flex flex-column gap-2">
				<h3>
					{#if description}
						<code>{id}</code>
						<clipboard-copy
							aria-label="Copy"
							data-copy-feedback="Copied!"
							value={id}
							class="Link--onHover color-fg-muted d-inline-block ml-2"
							tabindex="0"
							role="button"
						>
							<DomChef as={CopyIcon} class="v-align-baseline" />
						</clipboard-copy>
					{:else}
						<span class="color-fg-muted">
							This feature is no longer part of Refined GitHub.
						</span>
					{/if}
				</h3>

				{#if oldNames.length > 0}
					<div class="color-fg-muted mt-n3 tmp-mt-n3">
						<span class="text-small">previously named </span>
						{#each oldNames as name, index (name)}
							{#if index > 0}, {/if}<code>{name}</code>
						{/each}
					</div>
				{/if}

				{#if description}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div class="h3">{@html description}</div>
				{/if}

				<div class="no-wrap">
					<!-- The related issues are listed below the description on the bug report form -->
					{#if !isReportingBug}
						<RelatedIssuesCount featureId={id} />
					{/if}
					{#if !wasFeatureRemoved && !isReportingBug}
						{separator}
						{@render featureLink(newIssueUrl.href, 'Report bug')}
					{/if}
					{#if meta}
						{#if isCss && !meta.cssOnly}
							{separator}
							{@render featureLink(pathname.replace('.css', '.tsx'), 'See .tsx file')}
						{:else if !isCss && meta.css}
							{separator}
							{@render featureLink(pathname.replace(/\.(?:tsx|svelte)$/, '.css'), 'See .css file')}
						{/if}
					{/if}
					{#if wasFeatureRemoved}
						{separator}
						{@render featureLink(
							// This links to the full commit history, which will start with the commit that removed the file
							`https://github.com/refined-github/refined-github/commits/main/source/features/${id}.tsx`,
							'Commit history',
						)}
					{/if}
				</div>
			</div>

			<!-- eslint-disable-next-line refined-github/no-optional-chaining -- Undocumented feature, no meta  -->
			{#if meta?.screenshot}
				<a href={meta.screenshot} class="flex-self-center">
					<img
						src={meta.screenshot}
						class="d-block border"
						style:max-height="100px"
						style:max-width="150px"
						alt=""
					/>
				</a>
			{/if}
		</div>
	</div>

	<DisabledFeatureBanner id={id} />

	{#if isReportingBug}
		<RelatedIssuesList featureId={id} />
	{/if}
{/if}

<style>
	.rgh-feature-description {
		flex-basis: 300px !important;
		flex-grow: 1;

		:global(code, kbd) {
			font-size: 0.8em;
			line-height: 0.8;
		}
	}
</style>
