import {$$optional, $optional, closestElementOptional, elementExists} from 'select-dom';

export type LightboxImageItem = {
	element: HTMLImageElement;
	src: string;
	openUrl: string;
	title: string;
	segments: string[];
	alt: string;
};

export type ImageUrlCandidates = {
	src?: string;
	currentSrc?: string;
	canonicalSrc?: string;
};

export type LightboxImageEligibilityInput = {
	src: string;
	currentSrc?: string;
	canonicalSrc?: string;
	anchorHref?: string;
	classNames?: readonly string[];
	inMarkdownBody: boolean;
	inEmojiElement?: boolean;
	inInteractiveControl?: boolean;
	isHidden?: boolean;
	naturalWidth?: number;
	naturalHeight?: number;
	renderedWidth?: number;
	renderedHeight?: number;
	baseUrl?: string;
};

export type TableCellModel = {
	text: string;
	isHeader: boolean;
	hasEligibleImage: boolean;
	colspan: number;
	rowspan: number;
};

export type TableRowModel = {
	section: 'thead' | 'tbody' | 'tfoot';
	cells: TableCellModel[];
};

export type TableModel = {
	rows: TableRowModel[];
};

export type ImageTitleContext = {
	heading?: string;
	summary?: string;
	summaryBeforeHeading?: boolean;
	boldLead?: string;
	figcaption?: string;
	rowLabel?: string;
	colHeaders?: readonly string[];
	cellText?: string;
	alt?: string;
};

export const markdownBodySelectors = [
	'.markdown-body', // Classic PRs and issues
	'[data-testid="markdown-body"]', // React issues
] as const;

export const titleSeparator = ' · ';

const headingSelectors = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

const blockContainerSelectors = [
	'p', // Paragraph wrapping an image
	'li', // List item wrapping an image
	'blockquote', // Quoted image
	'div', // Generic block wrapper
] as const;

const imageExtensionPattern = /\.(?:png|jpe?g|gif|webp|avif|bmp|ico|tiff?|heic|svg)$/i;

const githubImageHosts = new Set([
	'user-images.githubusercontent.com',
	'private-user-images.githubusercontent.com',
	'camo.githubusercontent.com',
	'raw.githubusercontent.com',
	'cloud.githubusercontent.com',
	'objects.githubusercontent.com',
]);

const badgeHosts = new Set([
	'img.shields.io',
	'shields.io',
	'badgen.net',
	'flat.badgen.net',
	'badge.fury.io',
]);

const githubAssetPathPatterns = [
	/^\/user-attachments\/assets\/.+/i,
	/^\/[^/]+\/[^/]+\/assets\/.+/i,
	/^\/[^/]+\/[^/]+\/raw\/.+/i,
	/^\/[^/]+\/[^/]+\/blob\/.+\.(?:png|jpe?g|gif|webp|avif|bmp|ico|tiff?|heic|svg)$/i,
];

const genericAltPatterns = [
	/^(?:image|img|photo|picture|screen\s?shot|capture|attachment|preview|untitled|figure)(?:(?:\s*[#\-_]\s*|\s+)\d+|\d+)?(?:\.[0-9a-z]{2,5})?$/i,
	/^(?:screen\s?shot|cleanshot|pasted\s+image|scr|img)[\s\-_]+\d{4}[\s\-._]\d{2}[\s\-._]\d{2}/i,
	/^(?:img|dsc|pxl|scr)[-_]\d{3,}/i,
	/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}(?:\.[0-9a-z]{2,5})?$/i,
	/^[\da-f]{16,}(?:\.[0-9a-z]{2,5})?$/i,
];

const maxTableColspan = 64;
const maxTableGridWrites = 10_000;

function normalizeWhitespace(text: string): string {
	return text.replaceAll(/\s+/g, ' ').trim();
}

function nonEmpty(value: string | undefined): string | undefined {
	return value && value.length > 0 ? value : undefined;
}

function tryParseUrl(raw: string, baseUrl = 'https://github.com'): URL | undefined {
	try {
		return new URL(raw, baseUrl);
	} catch {
		return undefined;
	}
}

function normalizeUrlForComparison(
	raw: string | undefined,
	baseUrl: string,
): string | undefined {
	if (!raw) {
		return undefined;
	}

	const trimmed = raw.trim();
	if (!trimmed) {
		return undefined;
	}

	const parsed = tryParseUrl(trimmed, baseUrl);
	if (!parsed) {
		return trimmed;
	}

	parsed.hash = '';
	return parsed.href;
}

function isBadgeOrIconUrl(
	rawUrl: string,
	baseUrl = 'https://github.com',
): boolean {
	const parsed = tryParseUrl(rawUrl, baseUrl);
	if (!parsed) {
		return false;
	}

	const host = parsed.hostname.toLowerCase();
	if (host === 'avatars.githubusercontent.com' || badgeHosts.has(host)) {
		return true;
	}

	return host === 'github.githubassets.com' && parsed.pathname.includes('/images/icons/emoji/');
}

export function isImageAnchorHref(
	href: string,
	imageUrls: ImageUrlCandidates,
	baseUrl = 'https://github.com',
): boolean {
	const trimmed = href.trim();
	if (!trimmed || trimmed === '#' || /^data:image\//i.test(trimmed)) {
		return true;
	}

	const normalizedHref = normalizeUrlForComparison(trimmed, baseUrl);
	const candidates = [
		imageUrls.currentSrc,
		imageUrls.src,
		imageUrls.canonicalSrc,
	]
		.map(candidate => normalizeUrlForComparison(candidate, baseUrl))
		.filter((value): value is string => value !== undefined);

	if (normalizedHref && candidates.includes(normalizedHref)) {
		return true;
	}

	const parsed = tryParseUrl(trimmed, baseUrl);
	if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
		return false;
	}

	const host = parsed.hostname.toLowerCase();
	if (
		githubImageHosts.has(host)
		|| /^github-production-user-asset-[^.]+\.s3\.amazonaws\.com$/.test(host)
	) {
		return true;
	}

	if (host === 'github.com' || host.endsWith('.github.com')) {
		if (githubAssetPathPatterns.some(pattern => pattern.test(parsed.pathname))) {
			return true;
		}

		const rawParameter = parsed.searchParams.get('raw');
		if ((rawParameter === 'true' || rawParameter === '1') && imageExtensionPattern.test(parsed.pathname)) {
			return true;
		}
	}

	return imageExtensionPattern.test(parsed.pathname);
}

function isTinyOrBadgeDimensions(width: number, height: number): boolean {
	if (width <= 0 || height <= 0) {
		return false;
	}

	return (width <= 32 && height <= 32) || (height <= 24 && width <= 240);
}

function hasExcludedImageClass(classNames: readonly string[] | undefined): boolean {
	if (!classNames) {
		return false;
	}

	return classNames.some(name => name === 'emoji' || name === 'avatar' || name.startsWith('avatar-'));
}

function hasTinyImageDimensions(input: LightboxImageEligibilityInput): boolean {
	const renderedWidth = input.renderedWidth ?? 0;
	const renderedHeight = input.renderedHeight ?? 0;
	if (isTinyOrBadgeDimensions(renderedWidth, renderedHeight)) {
		return true;
	}

	const naturalWidth = input.naturalWidth ?? 0;
	const naturalHeight = input.naturalHeight ?? 0;
	return renderedWidth === 0
		&& renderedHeight === 0
		&& isTinyOrBadgeDimensions(naturalWidth, naturalHeight);
}

export function isEligibleLightboxImageInfo(
	input: LightboxImageEligibilityInput,
): boolean {
	if (
		!input.inMarkdownBody
		|| input.inEmojiElement === true
		|| input.inInteractiveControl === true
		|| input.isHidden === true
	) {
		return false;
	}

	const activeSource = (nonEmpty(input.currentSrc) ?? input.src).trim();
	if (!activeSource || hasExcludedImageClass(input.classNames)) {
		return false;
	}

	const baseUrl = input.baseUrl ?? 'https://github.com';
	if (
		isBadgeOrIconUrl(activeSource, baseUrl)
		|| (Boolean(input.canonicalSrc) && isBadgeOrIconUrl(input.canonicalSrc!, baseUrl))
	) {
		return false;
	}

	if (
		input.anchorHref !== undefined
		&& !isImageAnchorHref(
			input.anchorHref,
			{
				src: input.src,
				currentSrc: input.currentSrc,
				canonicalSrc: input.canonicalSrc,
			},
			baseUrl,
		)
	) {
		return false;
	}

	return !hasTinyImageDimensions(input);
}

function isParentheticalNoise(inner: string): boolean {
	const trimmed = inner.trim();
	if (!trimmed || trimmed.startsWith('/') || trimmed.includes('://')) {
		return true;
	}

	if (/[&?][^\s&=?]+=/.test(trimmed)) {
		return true;
	}

	return /^\.{0,2}\/[\w\-./]+$/.test(trimmed)
		|| /^[\w\-.]+(?:\/[\w\-.]+)+\.[0-9a-z]{1,6}$/i.test(trimmed);
}

export function cleanHeadingText(raw: string): string {
	let text = normalizeWhitespace(raw);
	if (!text) {
		return '';
	}

	// Strip a trailing parenthetical path/URL/file noise in O(n) without regex backtracking
	if (text.endsWith(')')) {
		const openIndex = text.lastIndexOf('(');
		if (openIndex > 0 && text.indexOf(')', openIndex) === text.length - 1) {
			const prefix = text.slice(0, openIndex).trim();
			const inner = text.slice(openIndex + 1, -1);
			if (prefix && isParentheticalNoise(inner)) {
				text = prefix;
			}
		}
	}

	return text.replace(/[:：]\s*$/, '').trim();
}

export function isGenericAltText(alt: string): boolean {
	const cleaned = normalizeWhitespace(alt);
	if (!cleaned) {
		return true;
	}

	return genericAltPatterns.some(pattern => pattern.test(cleaned));
}

function dedupeTitleSegments(
	rawSegments: ReadonlyArray<string | undefined>,
): string[] {
	const result: string[] = [];
	const seen = new Set<string>();

	for (const raw of rawSegments) {
		if (!raw) {
			continue;
		}

		const cleaned = normalizeWhitespace(raw);
		if (!cleaned) {
			continue;
		}

		const key = cleaned.toLowerCase();
		if (seen.has(key)) {
			continue;
		}

		seen.add(key);
		result.push(cleaned);
	}

	return result;
}

type PlacedCell = {
	cell: TableCellModel;
	rowIndex: number;
	colStart: number;
	colSpan: number;
};

function placeCellInGrid(
	grid: Array<Map<number, PlacedCell>>,
	placed: PlacedCell,
	rowSpan: number,
	totalWrites: number,
): number | undefined {
	let writes = totalWrites;
	for (let deltaRow = 0; deltaRow < rowSpan; deltaRow++) {
		const targetRow = placed.rowIndex + deltaRow;
		let rowMap = grid[targetRow];
		if (!rowMap) {
			rowMap = new Map();
			grid[targetRow] = rowMap;
		}

		for (let deltaColumn = 0; deltaColumn < placed.colSpan; deltaColumn++) {
			if (writes >= maxTableGridWrites) {
				return undefined;
			}

			writes++;
			const targetColumn = placed.colStart + deltaColumn;
			if (!rowMap.has(targetColumn)) {
				rowMap.set(targetColumn, placed);
			}
		}
	}

	return writes;
}

function buildTableGrid(
	table: TableModel,
	targetRowIndex: number,
	targetCellIndex: number,
): {grid: Array<Map<number, PlacedCell>>; targetPlaced: PlacedCell | undefined} | undefined {
	const grid: Array<Map<number, PlacedCell>> = [];
	let targetPlaced: PlacedCell | undefined;
	let totalWrites = 0;
	let sectionEnd = 0;

	for (const [rowIndex, row] of table.rows.entries()) {
		grid[rowIndex] ??= new Map();
		const currentRow = grid[rowIndex];
		let column = 0;

		if (rowIndex >= sectionEnd) {
			sectionEnd = rowIndex + 1;
			while (sectionEnd < table.rows.length && table.rows[sectionEnd].section === row.section) {
				sectionEnd++;
			}
		}

		for (const [cellIndex, cell] of row.cells.entries()) {
			while (currentRow.has(column)) {
				column++;
			}

			const colSpan = Math.min(maxTableColspan, Math.max(1, Math.floor(cell.colspan || 1)));
			const rowSpan = Math.min(sectionEnd - rowIndex, Math.max(1, Math.floor(cell.rowspan || 1)));
			const placed: PlacedCell = {
				cell,
				rowIndex,
				colStart: column,
				colSpan,
			};

			if (rowIndex === targetRowIndex && cellIndex === targetCellIndex) {
				targetPlaced = placed;
			}

			const nextWrites = placeCellInGrid(grid, placed, rowSpan, totalWrites);
			if (nextWrites === undefined) {
				return undefined;
			}

			totalWrites = nextWrites;
			column += colSpan;
		}
	}

	return {grid, targetPlaced};
}

function getHeaderRowIndices(table: TableModel): number[] {
	const explicitIndices: number[] = [];
	for (const [rowIndex, row] of table.rows.entries()) {
		if (row.section === 'thead') {
			explicitIndices.push(rowIndex);
		}
	}

	if (explicitIndices.length > 0) {
		return explicitIndices;
	}

	const firstRow = table.rows[0];
	if (
		firstRow
		&& firstRow.cells.length > 0
		&& firstRow.cells.every(cell => cell.isHeader && !cell.hasEligibleImage)
	) {
		return [0];
	}

	return [];
}

function collectColumnHeaders(
	grid: Array<Map<number, PlacedCell>>,
	headerRowIndices: readonly number[],
	targetRowIndex: number,
	targetPlaced: PlacedCell,
): string[] {
	const colHeaders: string[] = [];
	const colEnd = targetPlaced.colStart + targetPlaced.colSpan;

	for (const headerRowIndex of headerRowIndices) {
		if (headerRowIndex === targetRowIndex) {
			continue;
		}

		const rowMap = grid[headerRowIndex];
		if (!rowMap) {
			continue;
		}

		const visitedInRow = new Set<PlacedCell>();
		for (let column = targetPlaced.colStart; column < colEnd; column++) {
			const headerPlaced = rowMap.get(column);
			if (!headerPlaced || visitedInRow.has(headerPlaced) || headerPlaced.cell.hasEligibleImage) {
				continue;
			}

			visitedInRow.add(headerPlaced);
			const text = cleanHeadingText(headerPlaced.cell.text);
			if (text) {
				colHeaders.push(text);
			}
		}
	}

	return dedupeTitleSegments(colHeaders);
}

function findRowLabel(
	rowMap: Map<number, PlacedCell> | undefined,
	targetColStart: number,
): string | undefined {
	if (!rowMap) {
		return undefined;
	}

	const visitedRowCells = new Set<PlacedCell>();
	for (let column = 0; column < targetColStart; column++) {
		const candidate = rowMap.get(column);
		if (!candidate || visitedRowCells.has(candidate) || candidate.cell.hasEligibleImage) {
			continue;
		}

		visitedRowCells.add(candidate);
		const text = cleanHeadingText(candidate.cell.text);
		if (text) {
			return text;
		}
	}

	return undefined;
}

export function resolveTableCellLabels(
	table: TableModel,
	targetRowIndex: number,
	targetCellIndex: number,
): {
	rowLabel: string | undefined;
	colHeaders: string[];
	cellText: string | undefined;
} {
	const built = buildTableGrid(table, targetRowIndex, targetCellIndex);
	if (!built?.targetPlaced) {
		return {rowLabel: undefined, colHeaders: [], cellText: undefined};
	}

	const {grid, targetPlaced} = built;
	const headerRowIndices = getHeaderRowIndices(table);
	const colHeaders = collectColumnHeaders(grid, headerRowIndices, targetRowIndex, targetPlaced);
	const rowLabel = findRowLabel(grid[targetRowIndex], targetPlaced.colStart);
	const cellText = nonEmpty(cleanHeadingText(targetPlaced.cell.text));

	return {rowLabel, colHeaders, cellText};
}

export function buildLightboxTitleSegments(context: ImageTitleContext): string[] {
	const headingAndSummary = context.summaryBeforeHeading
		? [context.summary, context.heading]
		: [context.heading, context.summary];

	const rawStructural = [
		...headingAndSummary,
		context.boldLead,
		context.figcaption,
		context.rowLabel,
		...(context.colHeaders ?? []),
		context.cellText,
	];
	const dedupedStructural = dedupeTitleSegments(
		rawStructural.map(part => (part ? cleanHeadingText(part) : undefined)),
	);
	const cleanedAlt = context.alt ? normalizeWhitespace(context.alt) : '';

	if (dedupedStructural.length > 0) {
		if (cleanedAlt && !isGenericAltText(cleanedAlt)) {
			const joinedLower = dedupedStructural.join(' ').toLowerCase();
			if (cleanedAlt.toLowerCase() !== joinedLower) {
				return dedupeTitleSegments([...dedupedStructural, cleanedAlt]);
			}
		}

		return dedupedStructural;
	}

	return cleanedAlt ? [cleanedAlt] : [];
}

export function buildLightboxImageTitle(context: ImageTitleContext): string {
	return buildLightboxTitleSegments(context).join(titleSeparator);
}

// --- DOM helpers ---

function isElementHidden(element: Element): boolean {
	const closedDetails = closestElementOptional('details:not([open])', element);
	if (closedDetails && !closestElementOptional('summary', element)) {
		return true;
	}

	let current: Element | undefined = element;
	while (current) {
		if (current.hasAttribute('hidden')) {
			return true;
		}

		if (typeof globalThis.getComputedStyle === 'function' && current instanceof HTMLElement) {
			const style = globalThis.getComputedStyle(current);
			if (style.display === 'none' || style.visibility === 'hidden') {
				return true;
			}
		}

		if (current.matches(markdownBodySelectors.join(', '))) {
			break;
		}

		current = current.parentElement ?? undefined;
	}

	return false;
}

export function isEligibleLightboxImage(
	image: HTMLImageElement,
	container: Element,
): boolean {
	if (!container.contains(image) || closestElementOptional('.rgh-image-lightbox', image)) {
		return false;
	}

	const anchor = closestElementOptional('a[href]', image);
	const rect = image.getBoundingClientRect();

	return isEligibleLightboxImageInfo({
		src: image.getAttribute('src') ?? image.src,
		currentSrc: nonEmpty(image.currentSrc) ?? image.src,
		canonicalSrc: image.getAttribute('data-canonical-src') ?? undefined,
		anchorHref: anchor?.getAttribute('href') ?? undefined,
		classNames: [...image.classList],
		inMarkdownBody: true,
		inEmojiElement: closestElementOptional('g-emoji', image) !== undefined,
		inInteractiveControl: closestElementOptional('button, summary', image) !== undefined,
		isHidden: isElementHidden(image),
		naturalWidth: image.naturalWidth,
		naturalHeight: image.naturalHeight,
		renderedWidth: rect.width,
		renderedHeight: rect.height,
		baseUrl: typeof location === 'object' ? location.origin : 'https://github.com',
	});
}

function getHeadingTextFromBlock(block: Element): string | undefined {
	if (/^H[1-6]$/.test(block.tagName)) {
		return nonEmpty(block.textContent);
	}

	if (block.classList.contains('markdown-heading')) {
		return nonEmpty($optional(headingSelectors, block)?.textContent);
	}

	return undefined;
}

function getBoldLeadTextFromParagraph(paragraph: Element): string | undefined {
	if (paragraph.tagName !== 'P' || elementExists('img', paragraph)) {
		return undefined;
	}

	const fullText = normalizeWhitespace(paragraph.textContent);
	if (!fullText || fullText.length > 120) {
		return undefined;
	}

	const boldNodes = $$optional('strong, b', paragraph);
	if (boldNodes.length === 0) {
		return undefined;
	}

	const boldText = normalizeWhitespace(
		boldNodes.map(node => node.textContent).join(' '),
	);
	return boldText === fullText ? fullText : undefined;
}

function findInlineBoldLead(image: HTMLImageElement): string | undefined {
	const paragraph = closestElementOptional('p', image);
	if (!paragraph) {
		return undefined;
	}

	const strong = $optional('strong, b', paragraph);
	if (!strong) {
		return undefined;
	}

	const position = strong.compareDocumentPosition(image);
	// eslint-disable-next-line no-bitwise -- DOM compareDocumentPosition returns a bitmask
	if (!(position & Node.DOCUMENT_POSITION_FOLLOWING)) {
		return undefined;
	}

	const text = normalizeWhitespace(strong.textContent);
	return text && text.length <= 100 ? text : undefined;
}

function findPrecedingHeadingAndLead(
	anchorElement: Element,
	stopBoundary: Element,
): {
	heading: string | undefined;
	headingElement: Element | undefined;
	boldLead: string | undefined;
} {
	let heading: string | undefined;
	let headingElement: Element | undefined;
	let boldLead: string | undefined;
	let current: Element | undefined = anchorElement;
	let checkedImmediateSibling = false;

	while (current && current !== stopBoundary) {
		let sibling = current.previousElementSibling ?? undefined;
		while (sibling) {
			if (sibling.tagName === 'HR') {
				return {heading, headingElement, boldLead};
			}

			const headingText = getHeadingTextFromBlock(sibling);
			if (headingText) {
				heading = headingText;
				headingElement = sibling;
				return {heading, headingElement, boldLead};
			}

			if (!checkedImmediateSibling) {
				boldLead = getBoldLeadTextFromParagraph(sibling);
				checkedImmediateSibling = true;
			}

			sibling = sibling.previousElementSibling ?? undefined;
		}

		current = current.parentElement ?? undefined;
	}

	return {heading, headingElement, boldLead};
}

function buildTableModelFromDom(
	table: HTMLTableElement,
	targetCell: HTMLTableCellElement,
	markdownBody: Element,
): {model: TableModel; targetRowIndex: number; targetCellIndex: number} {
	const rows: TableRowModel[] = [];
	let targetRowIndex = -1;
	let targetCellIndex = -1;

	for (const tableRow of table.rows) {
		const parentTag = tableRow.parentElement?.tagName.toLowerCase();
		let section: TableRowModel['section'] = 'tbody';
		if (parentTag === 'thead') {
			section = 'thead';
		} else if (parentTag === 'tfoot') {
			section = 'tfoot';
		}

		const cells: TableCellModel[] = [];
		const domCells = [...tableRow.cells];
		for (const [cellIndex, cell] of domCells.entries()) {
			if (cell === targetCell) {
				targetRowIndex = rows.length;
				targetCellIndex = cellIndex;
			}

			const images = $$optional('img', cell);
			const hasEligibleImage = images.some(image => isEligibleLightboxImage(image, markdownBody));
			cells.push({
				text: cell.textContent,
				isHeader: cell.tagName === 'TH',
				hasEligibleImage,
				colspan: cell.colSpan || 1,
				rowspan: cell.rowSpan || 1,
			});
		}

		rows.push({section, cells});
	}

	return {
		model: {rows},
		targetRowIndex,
		targetCellIndex,
	};
}

function getContainedClosest<Selected extends Element>(
	selector: string | readonly string[],
	image: HTMLImageElement,
	markdownBody: Element,
): Selected | undefined {
	const match = closestElementOptional<Selected>(selector, image);
	return match && markdownBody.contains(match) ? match : undefined;
}

function resolveAnchorAndTableLabels(
	image: HTMLImageElement,
	markdownBody: Element,
	figure: Element | undefined,
): {
	anchor: Element;
	inTable: boolean;
	tableLabels: {
		rowLabel?: string;
		colHeaders?: readonly string[];
		cellText?: string;
	};
} {
	const cell = getContainedClosest<HTMLTableCellElement>('td, th', image, markdownBody);
	const table = cell ? closestElementOptional('table', cell) : undefined;
	if (cell && table && markdownBody.contains(table)) {
		const anchor = closestElementOptional('markdown-accessiblity-table', table) ?? table;
		const {model, targetRowIndex, targetCellIndex} = buildTableModelFromDom(table, cell, markdownBody);
		return {
			anchor,
			inTable: true,
			tableLabels: resolveTableCellLabels(model, targetRowIndex, targetCellIndex),
		};
	}

	const candidateBlock = closestElementOptional(blockContainerSelectors, image);
	const nonTableAnchor = figure
		?? (candidateBlock && candidateBlock !== markdownBody && markdownBody.contains(candidateBlock)
			? candidateBlock
			: image);

	return {
		anchor: nonTableAnchor,
		inTable: false,
		tableLabels: {},
	};
}

export function extractLightboxTitleSegments(
	image: HTMLImageElement,
	markdownBody: Element,
): string[] {
	const inDetails = getContainedClosest('details', image, markdownBody);
	const summaryText = inDetails
		? nonEmpty($optional(':scope > summary', inDetails)?.textContent)
		: undefined;

	const figure = getContainedClosest('figure', image, markdownBody);
	const figcaptionText = figure
		? nonEmpty($optional('figcaption', figure)?.textContent)
		: undefined;

	const {anchor, inTable, tableLabels} = resolveAnchorAndTableLabels(image, markdownBody, figure);
	const {heading, headingElement, boldLead} = findPrecedingHeadingAndLead(anchor, markdownBody);

	return buildLightboxTitleSegments({
		heading,
		summary: summaryText,
		summaryBeforeHeading: Boolean(inDetails && headingElement && inDetails.contains(headingElement)),
		boldLead: boldLead ?? (inTable ? undefined : findInlineBoldLead(image)),
		figcaption: figcaptionText,
		...tableLabels,
		alt: image.alt,
	});
}

export function collectLightboxItems(container: Element): LightboxImageItem[] {
	const images = $$optional('img', container);
	const items: LightboxImageItem[] = [];

	for (const image of images) {
		if (!isEligibleLightboxImage(image, container)) {
			continue;
		}

		const source = (nonEmpty(image.currentSrc) ?? image.src).trim();
		if (!source) {
			continue;
		}

		const anchor = closestElementOptional('a[href]', image);
		const openUrl = nonEmpty(anchor?.href) ?? source;
		const segments = extractLightboxTitleSegments(image, container);

		items.push({
			element: image,
			src: source,
			openUrl,
			title: segments.join(titleSeparator),
			segments,
			alt: image.alt.trim(),
		});
	}

	return items;
}
