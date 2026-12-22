import {$} from 'select-dom';
import {assert, describe, test} from 'vitest';

import {
	buildLightboxImageTitle,
	cleanHeadingText,
	collectLightboxItems,
	isEligibleLightboxImageInfo,
	isGenericAltText,
	isImageAnchorHref,
	resolveTableCellLabels,
	type TableModel,
} from './image-lightbox.js';

describe('isImageAnchorHref', () => {
	const imageUrls = {
		src: 'https://private-user-images.githubusercontent.com/123/shot.png?jwt=abc',
		currentSrc: 'https://private-user-images.githubusercontent.com/123/shot.png?jwt=abc',
		canonicalSrc: 'https://cdn.example.com/custom-image-endpoint',
	};

	test('allows GitHub attachments, image hosts, and direct image URLs', () => {
		assert.isTrue(isImageAnchorHref('https://github.com/user-attachments/assets/a1b2c3d4-e5f6', imageUrls));
		assert.isTrue(isImageAnchorHref('https://github.com/refined-github/refined-github/assets/12345/a1b2c3d4', imageUrls));
		assert.isTrue(isImageAnchorHref('https://user-images.githubusercontent.com/123/456.png', imageUrls));
		assert.isTrue(isImageAnchorHref('https://camo.githubusercontent.com/abc123/def456', imageUrls));
		assert.isTrue(
			isImageAnchorHref('https://github.com/refined-github/refined-github/blob/main/media/promo.png', imageUrls),
		);
		assert.isTrue(isImageAnchorHref('https://example.com/media/photo.webp', imageUrls));
		assert.isTrue(isImageAnchorHref('https://cdn.example.com/custom-image-endpoint', imageUrls));
		assert.isTrue(isImageAnchorHref('data:image/png;base64,AAAA', imageUrls));
		assert.isTrue(isImageAnchorHref('#', imageUrls));
	});

	test('rejects non-image web links', () => {
		assert.isFalse(isImageAnchorHref('https://github.com/refined-github/refined-github/actions/runs/1', imageUrls));
		assert.isFalse(isImageAnchorHref('https://preview.example.com/settings/appearance', imageUrls));
		assert.isFalse(isImageAnchorHref('https://github.com/refined-github/refined-github/blob/main/readme.md', imageUrls));
		assert.isFalse(isImageAnchorHref('mailto:user@example.com', imageUrls));
	});
});

describe('isEligibleLightboxImageInfo', () => {
	const base = {
		src: 'https://github.com/user-attachments/assets/abc-123',
		anchorHref: 'https://github.com/user-attachments/assets/abc-123',
		inMarkdownBody: true,
		renderedWidth: 640,
		renderedHeight: 400,
	};

	test('accepts eligible markdown images', () => {
		assert.isTrue(isEligibleLightboxImageInfo(base));
		assert.isTrue(isEligibleLightboxImageInfo({...base, anchorHref: undefined}));
		// Keep wide thin UI bar screenshots
		assert.isTrue(isEligibleLightboxImageInfo({...base, renderedWidth: 720, renderedHeight: 24}));
	});

	test('rejects non-target images', () => {
		assert.isFalse(isEligibleLightboxImageInfo({...base, inMarkdownBody: false}));
		assert.isFalse(
			isEligibleLightboxImageInfo({...base, anchorHref: 'https://github.com/refined-github/refined-github/actions'}),
		);
		assert.isFalse(isEligibleLightboxImageInfo({...base, classNames: ['emoji']}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, inEmojiElement: true}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, classNames: ['avatar-user']}));
		assert.isFalse(isEligibleLightboxImageInfo({
			...base,
			src: 'https://avatars.githubusercontent.com/u/1?v=4',
			anchorHref: undefined,
		}));
		assert.isFalse(isEligibleLightboxImageInfo({
			...base,
			src: 'https://camo.githubusercontent.com/abc',
			canonicalSrc: 'https://img.shields.io/badge/build-passing-green',
			anchorHref: undefined,
		}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, renderedWidth: 16, renderedHeight: 16}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, renderedWidth: 110, renderedHeight: 20}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, isHidden: true}));
		assert.isFalse(isEligibleLightboxImageInfo({...base, inInteractiveControl: true}));
	});
});

describe('cleanHeadingText', () => {
	test('strips trailing parenthetical route/URL/file noise', () => {
		assert.equal(cleanHeadingText('Appearance Settings (/settings/appearance?tab=theme)'), 'Appearance Settings');
		assert.equal(
			cleanHeadingText('Notification Preferences ( /settings/notifications?filter=all )'),
			'Notification Preferences',
		);
		assert.equal(cleanHeadingText('Preview Page (https://example.com/preview?step=2)'), 'Preview Page');
		assert.equal(cleanHeadingText('Dialog Component (source/features/image-lightbox.tsx)'), 'Dialog Component');
		assert.equal(cleanHeadingText('Before:'), 'Before');
	});

	test('preserves meaningful parentheticals and standalone paths', () => {
		assert.equal(cleanHeadingText('Dashboard (Desktop)'), 'Dashboard (Desktop)');
		assert.equal(cleanHeadingText('Navigation Bar (v2)'), 'Navigation Bar (v2)');
		assert.equal(cleanHeadingText('(/settings/appearance)'), '(/settings/appearance)');
	});

	test('handles pathological input in linear time', () => {
		const repeatedQueries = 'Heading (' + '?'.repeat(10_000) + ')';
		assert.equal(cleanHeadingText(repeatedQueries), repeatedQueries);
	});
});

describe('isGenericAltText', () => {
	test('detects generic screenshot names', () => {
		assert.isTrue(isGenericAltText(''));
		assert.isTrue(isGenericAltText('Image'));
		assert.isTrue(isGenericAltText('image.png'));
		assert.isTrue(isGenericAltText('Screenshot 7'));
		assert.isTrue(isGenericAltText('Screenshot 2026-12-22 at 10.15.32 AM'));
		assert.isTrue(isGenericAltText('CleanShot 2026-12-13 at 3 32 26 PM@2x'));
		assert.isTrue(isGenericAltText('Screen Shot 2026-01-05 at 9.00.00'));
		assert.isTrue(isGenericAltText('IMG_4821'));
		assert.isTrue(isGenericAltText('a1b2c3d4-e5f6-7890-abcd-ef1234567890.png'));
	});

	test('preserves descriptive alt text', () => {
		assert.isFalse(isGenericAltText('Settings dialog in dark theme'));
		assert.isFalse(isGenericAltText('Extended repository navigation with the fix'));
	});
});

describe('resolveTableCellLabels', () => {
	test('extracts row label and column header for a comparison table', () => {
		const table: TableModel = {
			rows: [
				{
					section: 'thead',
					cells: [
						{text: 'Theme', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: 'Before', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: 'After', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'Light', isHeader: false, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'Dark', isHeader: false, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
			],
		};

		const heading = 'Appearance Settings (/settings/appearance)';

		assert.equal(
			buildLightboxImageTitle({heading, ...resolveTableCellLabels(table, 1, 1), alt: 'Image'}),
			'Appearance Settings · Light · Before',
		);
		assert.equal(
			buildLightboxImageTitle({heading, ...resolveTableCellLabels(table, 1, 2), alt: 'Image'}),
			'Appearance Settings · Light · After',
		);
		assert.equal(
			buildLightboxImageTitle({heading, ...resolveTableCellLabels(table, 2, 1), alt: 'Screenshot 2026-12-22 at 10.00.00'}),
			'Appearance Settings · Dark · Before',
		);
		assert.equal(
			buildLightboxImageTitle({heading, ...resolveTableCellLabels(table, 2, 2), alt: 'Image'}),
			'Appearance Settings · Dark · After',
		);
	});

	test('handles colspan grouped headers and rowspan row labels', () => {
		const table: TableModel = {
			rows: [
				{
					section: 'thead',
					cells: [
						{text: 'Theme', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 2},
						{text: 'Desktop', isHeader: true, hasEligibleImage: false, colspan: 2, rowspan: 1},
					],
				},
				{
					section: 'thead',
					cells: [
						{text: 'Before', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: 'After', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'Dark', isHeader: false, hasEligibleImage: false, colspan: 1, rowspan: 2},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'Collapsed', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
			],
		};

		const result = resolveTableCellLabels(table, 3, 0);
		assert.deepEqual(result, {
			rowLabel: 'Dark',
			colHeaders: ['Desktop', 'Before'],
			cellText: 'Collapsed',
		});
		assert.equal(
			buildLightboxImageTitle({heading: 'Sidebar', ...result}),
			'Sidebar · Dark · Desktop · Before · Collapsed',
		);
	});

	test('supports tables without row labels or explicit thead', () => {
		const table: TableModel = {
			rows: [
				{
					section: 'tbody',
					cells: [
						{text: 'Before', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: 'After', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
			],
		};

		const before = resolveTableCellLabels(table, 1, 0);
		assert.deepEqual(before, {
			rowLabel: undefined,
			colHeaders: ['Before'],
			cellText: undefined,
		});
		assert.equal(
			buildLightboxImageTitle({heading: 'Header Redesign', ...before}),
			'Header Redesign · Before',
		);
	});

	test('supports markdown tables where the first image row is placed in thead', () => {
		const table: TableModel = {
			rows: [
				{
					section: 'thead',
					cells: [
						{text: 'Before', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: '', isHeader: true, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'After', isHeader: false, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1, rowspan: 1},
					],
				},
			],
		};

		assert.equal(
			buildLightboxImageTitle({
				heading: 'Screenshot',
				...resolveTableCellLabels(table, 0, 1),
				alt: 'CleanShot 2026-12-13 at 3 32 26 PM@2x',
			}),
			'Screenshot · Before',
		);
		assert.equal(
			buildLightboxImageTitle({
				heading: 'Screenshot',
				...resolveTableCellLabels(table, 1, 1),
				alt: 'CleanShot 2026-12-13 at 3 32 35 PM@2x',
			}),
			'Screenshot · After',
		);
	});

	test('handles extreme table spans in bounded time', () => {
		const extremeTable: TableModel = {
			rows: [
				{
					section: 'thead',
					cells: [
						{text: 'Theme', isHeader: true, hasEligibleImage: false, colspan: 1, rowspan: 1},
						{text: 'Before', isHeader: true, hasEligibleImage: false, colspan: 1000, rowspan: 65_534},
					],
				},
				{
					section: 'tbody',
					cells: [
						{text: 'Light', isHeader: false, hasEligibleImage: false, colspan: 1, rowspan: 65_534},
						{text: '', isHeader: false, hasEligibleImage: true, colspan: 1000, rowspan: 65_534},
					],
				},
			],
		};

		const result = resolveTableCellLabels(extremeTable, 1, 1);
		assert.equal(result.rowLabel, 'Light');
		assert.deepEqual(result.colHeaders, ['Before']);
	});
});

describe('buildLightboxImageTitle', () => {
	test('combines non-table context, deduplicates segments, and falls back to alt text', () => {
		assert.equal(
			buildLightboxImageTitle({
				heading: 'Error States',
				boldLead: 'Empty List:',
				alt: 'Image',
			}),
			'Error States · Empty List',
		);

		assert.equal(
			buildLightboxImageTitle({
				heading: 'Mobile Layout',
				summary: 'Expanded Screenshots',
				figcaption: 'Settings footer',
				alt: 'Screenshot 2026-12-22 at 11.12.00',
			}),
			'Mobile Layout · Expanded Screenshots · Settings footer',
		);

		assert.equal(
			buildLightboxImageTitle({
				heading: 'Appearance Settings (/settings/appearance)',
				summary: 'Visual Diffs',
				summaryBeforeHeading: true,
			}),
			'Visual Diffs · Appearance Settings',
		);

		assert.equal(
			buildLightboxImageTitle({
				heading: 'Visual Updates',
				alt: 'Updated navigation bar',
			}),
			'Visual Updates · Updated navigation bar',
		);

		assert.equal(
			buildLightboxImageTitle({
				heading: '  Appearance   Settings ',
				rowLabel: 'before',
				colHeaders: ['Before', '', 'Light'],
			}),
			'Appearance Settings · before · Light',
		);

		assert.equal(
			buildLightboxImageTitle({alt: 'Screenshot 2026-12-22 at 10.15.32 AM'}),
			'Screenshot 2026-12-22 at 10.15.32 AM',
		);
		assert.equal(buildLightboxImageTitle({alt: ''}), '');
	});
});

describe('collectLightboxItems', () => {
	test('collects eligible images from a markdown table and skips non-targets', () => {
		document.body.innerHTML = `
			<div class="markdown-body">
				<div class="markdown-heading"><h3>Appearance Settings (/settings/appearance)</h3></div>
				<table>
					<thead>
						<tr><th>Theme</th><th>Before</th><th>After</th></tr>
					</thead>
					<tbody>
						<tr>
							<td>Light</td>
							<td><a href="https://github.com/user-attachments/assets/a1"><img src="https://github.com/user-attachments/assets/a1" alt="Image"></a></td>
							<td><a href="https://github.com/user-attachments/assets/a2"><img src="https://github.com/user-attachments/assets/a2" alt="Image"></a></td>
						</tr>
					</tbody>
				</table>
				<p><a href="https://example.com/docs"><img src="https://github.com/user-attachments/assets/a3" alt="Docs"></a></p>
				<p><g-emoji><img class="emoji" src="https://github.githubassets.com/images/icons/emoji/sparkles.png" alt=":sparkles:"></g-emoji></p>
			</div>
		`;

		const container = $('.markdown-body');
		const items = collectLightboxItems(container);
		assert.equal(items.length, 2);
		assert.equal(items[0].title, 'Appearance Settings · Light · Before');
		assert.equal(items[1].title, 'Appearance Settings · Light · After');
	});
});
