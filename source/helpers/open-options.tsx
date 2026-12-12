import React from 'dom-chef';
import {messageRuntime} from 'webext-msg';

export default function openOptions(event: Event | React.UIEvent, query = ''): void {
	event.preventDefault();
	void messageRuntime({openOptionsPage: query});
}

export function OptionsLink(): JSX.Element {
	return <button type="button" onClick={openOptions} />;
}
