async function* createEventIterator<T extends Event>(
	element: EventTarget,
	eventName: string,
	{signal, once}: {
		signal?: AbortSignal;
		once?: boolean;
	} = {},
): AsyncGenerator<T> {
	const queue: T[] = [];
	let deferred: PromiseWithResolvers<void> = Promise.withResolvers();

	const handler = (event: Event): void => {
		queue.push(event as T);
		deferred.resolve();
		deferred = Promise.withResolvers();
	};

	try {
		element.addEventListener(eventName, handler, {once});

		while (!signal?.aborted) {
			if (queue.length === 0) {
				// eslint-disable-next-line no-await-in-loop -- Waiting for the next event
				await deferred.promise;
			}

			yield queue.shift()!;

			if (once) {
				break;
			}
		}
	} finally {
		element.removeEventListener(eventName, handler);
	}
}

export default createEventIterator;
