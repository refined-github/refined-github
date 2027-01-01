/* eslint-disable @typescript-eslint/naming-convention -- Declaration merging */
/* eslint-disable @typescript-eslint/consistent-type-definitions -- Declaration merging */

declare module '*.svelte';
declare module '*.css';
declare module '*.gql' {
	export = string;
}
declare module '*.svg' {
	export = string;
}

type AnyObject = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- `init` functions may return nothing
type FeatureInitResult = void | false;
type FeatureId = string & {feature: true};
interface FeatureMeta {
	id: FeatureId;
	description: string;
	screenshot: string | null; // eslint-disable-line unicorn/no-null -- We use `null` in the JSON file
	css?: true;
	cssOnly?: true;
}

type Not<Yes, No> = Yes extends No ? never : Yes;
type UnslashedString<S extends string> = Not<S, `/${string}` | `${string}/`>;

// These types are unnecessarily loose
// https://dom.spec.whatwg.org/#dom-node-textcontent
interface ChildNode {
	textContent: string;
}
interface Text {
	textContent: string;
}
interface Element {
	textContent: string;
}

// Custom UI events specific to GitHub
interface GlobalEventHandlersEventMap {
	'pjax:error': CustomEvent;
	'page:loaded': CustomEvent;
	'turbo:visit': CustomEvent;
}

interface HTMLElementTagNameMap {
	'rgh-options': HTMLElement & {domain: string};
}

declare namespace JSX {
	interface IntrinsicElements {
		'anchored-position': BaseElement & {anchor?: string; popover?: string};
		'batch-deferred-content': BaseElement;
		'details-menu': BaseElement & {src?: string; preload?: boolean};
		'feature-item': BaseElement & {id: string; 'data-text': string};
		'has-rgh-inner': BaseElement;
		'has-rgh': BaseElement;
		'include-fragment': BaseElement & {src?: string};
		'relative-time': BaseElement & {datetime: string};
		'segmented-control': BaseElement;
		'time-ago': BaseElement & {datetime: string; format?: string};
		'tool-tip': BaseElement & {for?: string};
		label: BaseElement & {for?: string};
	}

	type BaseElement = IntrinsicElements['div'];
	interface IntrinsicAttributes extends BaseElement {
		width?: number;
		height?: number;
	}
}

// Drop after https://togithub.com/Microsoft/TypeScript/issues/30928
// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- Declaration merging
interface NamedNodeMap {
	[key: string]: Attr;
}

// Drop after https://togithub.com/Microsoft/TypeScript/issues/30928
// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- Declaration merging
interface HTMLFormControlsCollection {
	[key: string]: HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement | HTMLSelectElement;
}

// Make `element.cloneNode()` preserve its type instead of returning Node
interface Node extends EventTarget {
	// eslint-disable-next-line @typescript-eslint/method-signature-style -- Declaration merging requires a method signature
	cloneNode(deep?: boolean): this;
}

interface SignalAsOptions {
	signal?: AbortSignal;
}
