/* eslint-disable unicorn/no-abusive-eslint-disable -- Uses globals */
/* eslint-disable -- Uses globals */
export const marker = 'All PRs must include screenshots';
const templateMarker = '**Please follow the PR template.** ';
const closingNotice =
	`**${marker} showing the changes or fixes.** This PR will be automatically closed if none are added.`;

export function getViolation({user, title, body}) {
	if (user?.login === 'fregante') {
		return;
	}

	body = body?.trim() ?? '';

	if (/## Test URLs\s+## Screenshots?$/i.test(body)) {
		return 'template';
	}

	const isAi = title.startsWith('AI:')
		|| /npx|build:bundle|build:typescript|Verification|Validation|Summary|Changes|Testing|—/.test(body);
	const hasImage = /!\[|<img\b|<video\b|github\.com\/user-attachments\/assets\//i.test(body);

	if (isAi && !hasImage) {
		return 'screenshots';
	}
}

export async function blockAi({github, context, core}) {
	const pr = context.payload.pull_request;
	const {owner, repo} = context.repo;

	const violation = getViolation(pr);

	if (!violation) {
		core.info(`PR #${pr.number} does not need a reminder.`);
		return;
	}

	const {data: comments} = await github.rest.issues.listComments({
		owner,
		repo,
		issue_number: pr.number,
		per_page: 5,
	});

	const alreadyProcessed = comments.some(
		comment =>
			comment.user?.type === 'Bot'
			&& (comment.body?.includes(marker) || comment.body?.includes(templateMarker)),
	);

	if (alreadyProcessed) {
		core.info(`PR #${pr.number} was already processed; skipping.`);
		return;
	}

	const body = violation === 'template'
		? [
			`${templateMarker}The description of this PR is the unmodified template, with no test URLs or screenshots.`,
			'',
			closingNotice,
			'',
			'Next steps:',
			'1. Read the template and the Contributing page linked in it.',
			'2. Update the PR body with real URLs where you tested the change, and a screenshot/video/gif of it working.',
			'3. If the PR gets closed, wait for a human to review it and reopen it.',
		]
		: [
			closingNotice,
			'',
			'Next steps:',
			'1. Update the PR body with a screenshot/video/gif of the working PR.',
			'2. If the PR gets closed, wait for a human to review it and reopen it.',
		];

	await github.rest.issues.createComment({
		owner,
		repo,
		issue_number: pr.number,
		body: body.join('\n'),
	});
}

export async function inheritLabels({github, context, core}) {
	const allowed = ['bug', 'enhancement', 'meta'];
	const {owner, repo} = context.repo;
	const pr = context.payload.pull_request;

	const query = `
		query($owner:String!, $repo:String!, $number:Int!) {
			repository(owner:$owner, name:$repo) {
				pullRequest(number:$number) {
					closingIssuesReferences(first: 10) {
						nodes {
							labels(first: 20) {
								nodes { name }
							}
						}
					}
				}
			}
		}
	`;

	const res = await github.graphql(query, {
		owner,
		repo,
		number: pr.number,
	});

	const labels = new Set();

	if (/^(?:Meta:|Bump|Update|Lint)|rgh-/.test(pr.title)) {
		labels.add('meta');
	}

	if (/restore feature/i.test(pr.title)) {
		labels.add('bug');
	}

	for (
		const issue of res.repository.pullRequest.closingIssuesReferences.nodes
	) {
		for (const label of issue.labels.nodes) {
			if (allowed.includes(label.name)) {
				labels.add(label.name);
			}
		}
	}

	if (labels.size > 0) {
		await github.rest.issues.addLabels({
			owner,
			repo,
			issue_number: pr.number,
			labels: [...labels],
		});
	}
}
