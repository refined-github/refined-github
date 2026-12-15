/* eslint-disable @typescript-eslint/consistent-type-definitions -- Declaration merging */
/* eslint-disable unicorn/no-null -- The API does return `null`, not `undefined` */
/* eslint-disable @typescript-eslint/method-signature-style -- Declaration merging requires method signatures */
import type {StrictlyParseSelector} from 'typed-query-selector/parser.js';

declare global {
	interface ParentNode {
		querySelector<S extends string>(selector: S | readonly S[]): StrictlyParseSelector<S, HTMLElement> | null;

		querySelectorAll<S extends string>(
			selector: S | readonly S[],
		): NodeListOf<StrictlyParseSelector<S, HTMLElement>>;
	}

	interface Element {
		closest<S extends string>(selector: S | readonly S[]): StrictlyParseSelector<S, HTMLElement> | null;
		matches(selectors: string | readonly string[]): boolean;
	}
}
