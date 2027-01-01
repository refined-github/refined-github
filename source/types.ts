export type AnyObject = Record<string, any>;
export type FeatureInitResult = void | false;
export type FeatureId = string & {feature: true};
export type FeatureMeta = {
	id: FeatureId;
	description: string;
	screenshot: string | null; // eslint-disable-line unicorn/no-null -- We use `null` in the JSON file
	css?: true;
	cssOnly?: true;
};

export type Not<Yes, No> = Yes extends No ? never : Yes;
export type UnslashedString<S extends string> = Not<S, `/${string}` | `${string}/`>;

export type SignalAsOptions = {
	signal?: AbortSignal;
};
