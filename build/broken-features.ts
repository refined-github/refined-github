import process from 'node:process';

// @ts-expect-error TS5097 -- Same reason: the extension is only allowed when emitting, and this file is never emitted
// eslint-disable-next-line n/file-extension-in-import -- Node runs this file directly, so it needs the real extension
import {getImportedFeatures} from './readme-parser.ts';

type Issue = {
	number: number;
	title: string;
	body: string;
	createdAt: string;
	reactions: {nodes: Array<{createdAt: string}>};
};

const csvUrl = 'https://raw.githubusercontent.com/refined-github/yolo/main/broken-features.csv';

const features = new Set<string>(getImportedFeatures());

const mentioned = (
	text: string,
): string[] => [...new Set(text.match(/[a-z][\da-z]*(?:-[\da-z]+)*/g)).intersection(features)];

function parseFeatures({title, body}: Issue): string[] {
	const fromTitle = mentioned(title);
	if (fromTitle.length > 0) {
		return fromTitle;
	}

	// The body is only trusted if it points at a single feature
	const fromBody = mentioned(body);
	return fromBody.length === 1 ? fromBody : [];
}

const csvResponse = await fetch(csvUrl);
if (!csvResponse.ok) {
	throw new Error(`${csvResponse.status} ${csvUrl}`);
}

// Rows are `feature,issue,fix version`; a row without a version is still disabled
const csv = await csvResponse.text();
const rows = csv.split('\n').map(line => {
	const [feature, issue, version] = line.split(',').map(cell => cell.trim());
	return {feature, issue, version};
});

const repo = 'refined-github/refined-github';
const hour = 3_600_000;
// [upvotes, within this many hours of the issue being opened]
const thresholds = [[5, 24], [10, 48]] as const;

const since = new Date(Date.now() - (7 * 24 * hour)).toISOString().slice(0, 10);
const response = await fetch('https://api.github.com/graphql', {
	method: 'POST',
	headers: {authorization: `Bearer ${process.env.GITHUB_TOKEN}`},
	body: JSON.stringify({
		query: `query($q: String!) {
			search(query: $q, type: ISSUE, first: 100) {
				nodes {
					... on Issue {
						number title body createdAt
						reactions(content: THUMBS_UP, first: 10, orderBy: {field: CREATED_AT, direction: ASC}) {
							nodes { createdAt }
						}
					}
				}
			}
		}`,
		variables: {q: `repo:${repo} is:issue is:open label:bug created:>=${since}`},
	}),
});
const {data, errors} = await response.json() as {data: {search: {nodes: Issue[]}}; errors?: unknown};
if (errors !== undefined || !response.ok) {
	throw new Error(JSON.stringify(errors ?? response.status));
}

const group = '@refined-github/maintainers';
const csvEditUrl = 'https://github.com/refined-github/yolo/edit/main/broken-features.csv';

function getMessage(issue: number, ids: string[], [upvotes, hours]: readonly [number, number]): string {
	const [is, it, lines] = ids.length === 1 ? ['is', 'it', 'this line'] : ['are', 'them', 'these lines'];
	const list = ids.map(id => `\`${id}\``).join(', ');
	const rowsToAdd = ids.map(id => `${id},${issue},`).join('\n');
	return `${group} it looks like ${list} ${is} broken (${upvotes} 👍 within ${hours} hours), disable ${it}?

If yes, add ${lines} to [\`broken-features.csv\`](${csvEditUrl}):

\`\`\`csv
${rowsToAdd}
\`\`\``;
}

const questions: Array<{number: number; message: string}> = [];
for (const issue of data.search.nodes) {
	const threshold = thresholds.find(([upvotes, hours]) =>
		issue.reactions.nodes.length >= upvotes
		&& Date.parse(issue.reactions.nodes[upvotes - 1].createdAt) - Date.parse(issue.createdAt) <= hours * hour
	);
	// Skip issues that are already in the file, and features that are already disabled
	if (!threshold || rows.some(row => row.issue === String(issue.number))) {
		continue;
	}

	const ids = parseFeatures(issue).filter(id => rows.every(row => row.feature !== id || row.version));
	if (ids.length > 0) {
		questions.push({number: issue.number, message: getMessage(issue.number, ids, threshold)});
	}
}

console.log(JSON.stringify(questions));
