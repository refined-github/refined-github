import './image-lightbox.css';

import delegate, {type DelegateEvent} from 'delegate-it';
import React from 'dom-chef';
import {isAlteredClick} from 'filter-altered-clicks';
import * as pageDetect from 'github-url-detection';
import ChevronLeftIcon from 'octicons-plain-react/ChevronLeft';
import ChevronRightIcon from 'octicons-plain-react/ChevronRight';
import LinkExternalIcon from 'octicons-plain-react/LinkExternal';
import XIcon from 'octicons-plain-react/X';
import ZoomInIcon from 'octicons-plain-react/ZoomIn';
import ZoomOutIcon from 'octicons-plain-react/ZoomOut';
import {closestElementOptional} from 'select-dom';

import features from '../feature-manager.js';
import abortableClassName from '../helpers/abortable-classname.js';
import {
	collectLightboxItems,
	isEligibleLightboxImage,
	type LightboxImageItem,
	markdownBodySelectors,
	titleSeparator,
} from '../helpers/image-lightbox.js';

type ActiveLightboxState = {
	dialog: HTMLElement;
	counterElement: HTMLElement;
	titleElement: HTMLElement;
	zoomButton: HTMLElement;
	openLink: HTMLAnchorElement;
	previousButton: HTMLElement;
	nextButton: HTMLElement;
	navigationHintElement: HTMLElement;
	stageElement: HTMLElement;
	imageElement: HTMLImageElement;
	items: LightboxImageItem[];
	index: number;
	zoomed: boolean;
	previousFocus: HTMLElement | undefined;
	handleKeydown: (event: KeyboardEvent) => void;
};

let activeLightbox: ActiveLightboxState | undefined;

function renderTitle(titleElement: HTMLElement, item: LightboxImageItem): void {
	titleElement.replaceChildren();
	titleElement.title = item.title;

	if (item.segments.length === 0) {
		titleElement.hidden = true;
		return;
	}

	titleElement.hidden = false;
	for (const [index, segment] of item.segments.entries()) {
		if (index > 0) {
			titleElement.append(
				<span className="rgh-image-lightbox-separator">{titleSeparator}</span>,
			);
		}

		titleElement.append(
			<span className={index === item.segments.length - 1 ? 'rgh-image-lightbox-segment-last' : undefined}>
				{segment}
			</span>,
		);
	}
}

function applyZoomState(state: ActiveLightboxState, zoomed: boolean): void {
	state.zoomed = zoomed;
	state.stageElement.classList.toggle('rgh-image-lightbox-zoomed', zoomed);
	state.zoomButton.replaceChildren(zoomed ? <ZoomOutIcon /> : <ZoomInIcon />);
	state.zoomButton.setAttribute('aria-label', zoomed ? 'Zoom out' : 'Zoom in');
	state.zoomButton.title = zoomed ? 'Fit to viewport' : 'Zoom in';
	state.zoomButton.setAttribute('aria-pressed', String(zoomed));

	if (!zoomed) {
		state.imageElement.style.width = '';
		state.stageElement.scrollTo(0, 0);
		return;
	}

	const stageRect = state.stageElement.getBoundingClientRect();
	const {naturalWidth, naturalHeight} = state.imageElement;
	if (
		naturalWidth > 0
		&& naturalHeight > 0
		&& naturalWidth <= stageRect.width - 64
		&& naturalHeight <= stageRect.height - 64
	) {
		state.imageElement.style.width = String(Math.round(naturalWidth * 1.5)) + 'px';
	} else {
		state.imageElement.style.width = '';
	}
}

function renderActiveItem(state: ActiveLightboxState): void {
	const item = state.items[state.index];
	if (!item) {
		return;
	}

	applyZoomState(state, false);

	state.imageElement.src = item.src;
	state.imageElement.alt = item.title || item.alt || 'Lightbox image';
	state.counterElement.textContent = `${state.index + 1} / ${state.items.length}`;
	renderTitle(state.titleElement, item);

	state.openLink.href = item.openUrl;
	const hasMultiple = state.items.length > 1;
	state.previousButton.hidden = !hasMultiple;
	state.nextButton.hidden = !hasMultiple;
	state.navigationHintElement.hidden = !hasMultiple;

	state.dialog.setAttribute(
		'aria-label',
		item.title ? 'Image lightbox: ' + item.title : 'Image lightbox',
	);
}

function stepLightbox(delta: number): void {
	if (!activeLightbox || activeLightbox.items.length <= 1) {
		return;
	}

	const count = activeLightbox.items.length;
	activeLightbox.index = (activeLightbox.index + delta + count) % count;
	renderActiveItem(activeLightbox);
}

function closeLightbox(): void {
	if (!activeLightbox) {
		return;
	}

	const state = activeLightbox;
	activeLightbox = undefined;

	globalThis.removeEventListener('keydown', state.handleKeydown, {capture: true});
	document.documentElement.classList.remove('rgh-image-lightbox-open');
	state.dialog.remove();

	// Restore focus only if the triggering element is still in the document
	if (state.previousFocus?.isConnected) {
		state.previousFocus.focus({preventScroll: true});
	}
}

function openLightbox(
	items: LightboxImageItem[],
	startIndex: number,
	triggerElement: HTMLElement | undefined,
): void {
	closeLightbox();

	const counterElement = <span className="rgh-image-lightbox-counter" />;
	const titleElement = <div className="rgh-image-lightbox-title" />;

	const zoomButton = (
		<button
			type="button"
			className="rgh-image-lightbox-button rgh-image-lightbox-button-icon"
		/>
	);

	const openLink = (
		<a
			className="rgh-image-lightbox-button"
			target="_blank"
			rel="noopener noreferrer"
			aria-label="Open image in new tab"
		>
			<LinkExternalIcon />
			<span className="rgh-image-lightbox-open-label">Open in new tab</span>
		</a>
	) as unknown as HTMLAnchorElement;

	const closeButton = (
		<button
			type="button"
			className="rgh-image-lightbox-button rgh-image-lightbox-button-icon"
			aria-label="Close lightbox"
			title="Close (Esc)"
		>
			<XIcon />
		</button>
	);

	const imageElement = (
		<img
			className="rgh-image-lightbox-image"
			draggable={false}
		/>
	) as unknown as HTMLImageElement;

	const stageElement = (
		<div className="rgh-image-lightbox-stage">
			{imageElement}
		</div>
	);

	const previousButton = (
		<button
			type="button"
			className="rgh-image-lightbox-nav rgh-image-lightbox-prev"
			aria-label="Previous image"
			title="Previous (←)"
		>
			<ChevronLeftIcon width={22} height={22} />
		</button>
	);

	const nextButton = (
		<button
			type="button"
			className="rgh-image-lightbox-nav rgh-image-lightbox-next"
			aria-label="Next image"
			title="Next (→)"
		>
			<ChevronRightIcon width={22} height={22} />
		</button>
	);

	const navigationHintElement = (
		<span className="rgh-image-lightbox-hint">
			<kbd className="rgh-image-lightbox-kbd">←</kbd>
			<kbd className="rgh-image-lightbox-kbd">→</kbd>
			<span>Navigate</span>
		</span>
	);

	const dialog = (
		<div
			className="rgh-image-lightbox"
			role="dialog"
			aria-modal="true"
			aria-label="Image lightbox"
			tabIndex={-1}
		>
			<div className="rgh-image-lightbox-header">
				<div className="rgh-image-lightbox-meta">
					{counterElement}
					{titleElement}
				</div>
				<div className="rgh-image-lightbox-actions">
					{zoomButton}
					{openLink}
					{closeButton}
				</div>
			</div>
			{stageElement}
			{previousButton}
			{nextButton}
			<div className="rgh-image-lightbox-footer">
				{navigationHintElement}
				<span className="rgh-image-lightbox-hint">Click image to zoom</span>
				<span className="rgh-image-lightbox-hint">
					<kbd className="rgh-image-lightbox-kbd">Esc</kbd>
					<span>Close</span>
				</span>
			</div>
		</div>
	);

	const handleKeydown = (event: KeyboardEvent): void => {
		if (!activeLightbox) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			closeLightbox();
			return;
		}

		if (event.key === 'Tab') {
			const focusables: HTMLElement[] = [
				zoomButton,
				openLink,
				closeButton,
				...(previousButton.hidden ? [] : [previousButton]),
				...(nextButton.hidden ? [] : [nextButton]),
			];
			const current = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
			const currentIndex = current ? focusables.indexOf(current) : -1;
			const delta = event.shiftKey ? -1 : 1;
			const nextIndex = currentIndex === -1
				? (event.shiftKey ? focusables.length - 1 : 0)
				: (currentIndex + delta + focusables.length) % focusables.length;

			event.preventDefault();
			event.stopPropagation();
			focusables[nextIndex].focus();
			return;
		}

		if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
			return;
		}

		if (event.key === 'ArrowLeft' && activeLightbox.items.length > 1) {
			event.preventDefault();
			event.stopPropagation();
			stepLightbox(-1);
		} else if (event.key === 'ArrowRight' && activeLightbox.items.length > 1) {
			event.preventDefault();
			event.stopPropagation();
			stepLightbox(1);
		}
	};

	const state: ActiveLightboxState = {
		dialog,
		counterElement,
		titleElement,
		zoomButton,
		openLink,
		previousButton,
		nextButton,
		navigationHintElement,
		stageElement,
		imageElement,
		items,
		index: startIndex,
		zoomed: false,
		previousFocus: triggerElement,
		handleKeydown,
	};

	closeButton.addEventListener('click', closeLightbox);
	previousButton.addEventListener('click', () => {
		stepLightbox(-1);
	});
	nextButton.addEventListener('click', () => {
		stepLightbox(1);
	});
	zoomButton.addEventListener('click', () => {
		applyZoomState(state, !state.zoomed);
	});
	imageElement.addEventListener('click', event => {
		event.stopPropagation();
		applyZoomState(state, !state.zoomed);
	});
	stageElement.addEventListener('click', event => {
		if (event.target === stageElement) {
			closeLightbox();
		}
	});

	document.documentElement.classList.add('rgh-image-lightbox-open');
	activeLightbox = state;
	renderActiveItem(state);

	document.body.append(dialog);
	globalThis.addEventListener('keydown', handleKeydown, {capture: true});

	requestAnimationFrame(() => {
		dialog.classList.add('rgh-image-lightbox-visible');
	});
	dialog.focus({preventScroll: true});
}

function handleImageClick(event: DelegateEvent<MouseEvent, HTMLImageElement>): void {
	if (event.defaultPrevented || event.button !== 0 || isAlteredClick(event)) {
		return;
	}

	const image = event.delegateTarget;
	const container = closestElementOptional(markdownBodySelectors, image);
	if (!container || !isEligibleLightboxImage(image, container)) {
		return;
	}

	const items = collectLightboxItems(container);
	const index = items.findIndex(item => item.element === image);
	if (index === -1) {
		return;
	}

	event.preventDefault();
	event.stopPropagation();

	const trigger = closestElementOptional('a[href]', image)
		?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);

	openLightbox(items, index, trigger);
}

function init(signal: AbortSignal): void {
	abortableClassName(document.documentElement, signal, 'rgh-image-lightbox-active');
	delegate(
		[
			'.markdown-body img', // Classic PRs and issues
			'[data-testid="markdown-body"] img', // React issues
		],
		'click',
		handleImageClick,
		{signal, capture: true},
	);
	signal.addEventListener('abort', closeLightbox);
}

void features.add(import.meta.url, {
	include: [
		pageDetect.isPR,
		pageDetect.isIssue,
	],
	init,
});

/*

Test URLs:

- PR with comparison table: https://github.com/refined-github/refined-github/pull/10463
- PR with Before/After headings: https://github.com/refined-github/refined-github/pull/10460
- Issue with multiple screenshots: https://github.com/refined-github/refined-github/issues/10486

*/
