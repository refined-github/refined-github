export default function saveError({message, filename, lineno}) {
	void chrome.storage.session.set({backgroundError: `${message} (${filename}:${lineno})`});
}

globalThis.addEventListener('error', saveError);
