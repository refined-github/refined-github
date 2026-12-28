/* eslint-disable unicorn/no-abusive-eslint-disable -- Uses globals */
/* eslint-disable -- Uses globals */
import {marker, needsScreenshots} from './pr.js';

const daysAgo = days => new Date(Date.now() - (days * 86_400_000)).toISOString().slice(0, 10);

export async function closeWithoutScreenshots({github, context, core}) {
	const {owner, repo} = context.repo;

	const {data} = await github.rest.search.issuesAndPullRequests({
		q: `repo:${owner}/${repo} is:pr is:open created:<${daysAgo(1)} "${marker}"`,
		per_page: 100,
	});

	for (const pr of data.items) {
		if (pr.author_association === 'COLLABORATOR' || !needsScreenshots(pr)) {
			continue;
		}

		const events = await github.paginate(github.rest.issues.listEvents, {owner, repo, issue_number: pr.number});

		// A human reopened it, leave it alone
		if (events.some(({event}) => event === 'reopened')) {
			continue;
		}

		await github.rest.issues.update({
			owner,
			repo,
			issue_number: pr.number,
			state: 'closed',
		});

		core.info(`Closed ${pr.html_url}`);
	}
}

export async function lockAiSpam({github, context, core}) {
	const {owner, repo} = context.repo;

	const from = daysAgo(30);
	const to = daysAgo(6);

	const {data} = await github.rest.search.issuesAndPullRequests({
		q: `repo:${owner}/${repo} is:pr is:closed is:unmerged comments:<5 closed:${from}..${to} "${marker}"`,
	});

	await Promise.all(data.items.map(async issue => {
		console.log(issue.html_url, issue.title);
		if (issue.author_association === 'COLLABORATOR') {
			core.info('- skipped, collaborator');
			return;
		}

		if (!needsScreenshots(issue)) {
			core.info('- skipped, no longer matches');
			return;
		}

		await github.rest.issues.update({
			owner,
			repo,
			issue_number: issue.number,
			title: 'AI SPAM',
		});

		await github.rest.issues.lock({
			owner,
			repo,
			issue_number: issue.number,
			lock_reason: 'spam',
		});

		core.info('- renamed and locked');
	}));
}
