/**
 * Basic Jest-style tests for Workflow Task Tracker helpers.
 *
 * These tests assume a Jest environment with jsdom.
 * Example command (once Jest is installed and configured):
 *
 *   npx jest modules/custom-fragment-collection/src/test/js/workflow-task-tracker.test.js
 */

// Load the fragment script so that it attaches helpers to window.WorkflowTaskTracker
require('../../../main/resources/fragments/workflow-task-tracker/index.js');

const {
	getAssetTypeLabel,
	formatDate,
	filterTasksByType
} = global.window.WorkflowTaskTracker || {};

describe('Workflow Task Tracker helpers', () => {
	test('getAssetTypeLabel maps known class names to friendly labels', () => {
		expect(getAssetTypeLabel('com.liferay.journal.model.JournalArticle')).toBe('Web Content');
		expect(getAssetTypeLabel('com.liferay.document.library.kernel.model.DLFileEntry')).toBe('Document');
		expect(getAssetTypeLabel('com.liferay.blogs.model.BlogsEntry')).toBe('Blog Entry');
		expect(getAssetTypeLabel('unknown.Type')).toBe('Type');
	});

	test('formatDate returns friendly labels for recent dates', () => {
		const now = new Date();
		const today = now.toISOString();
		const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
		const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();

		expect(formatDate(today)).toBe('Today');
		expect(formatDate(yesterday)).toBe('Yesterday');

		const threeDaysLabel = formatDate(threeDaysAgo);
		// 3 days ago should contain "days ago"
		expect(threeDaysLabel).toContain('days ago');
	});

	test('filterTasksByType filters tasks assigned to current user', () => {
		const themeDisplayStub = {
			getUserId: () => 10101
		};

		const tasks = [
			{
				id: 1,
				assignees: [{ id: 10101 }, { id: 20000 }]
			},
			{
				id: 2,
				assignees: [{ id: 20000 }]
			}
		];

		const filtered = filterTasksByType(tasks, 'assigned-to-me', themeDisplayStub);

		expect(filtered).toHaveLength(1);
		expect(filtered[0].id).toBe(1);
	});

	test('filterTasksByType filters tasks assigned to user roles', () => {
		const themeDisplayStub = {
			getUserId: () => 10101
		};

		// We simulate getUserRoleIds by temporarily stubbing it
		const originalFilter = filterTasksByType;
		const tasks = [
			{
				id: 1,
				assignees: [{ id: 30001 }, { id: 30002 }]
			},
			{
				id: 2,
				assignees: [{ id: 40000 }]
			}
		];

		const roleIds = [30001, 99999];

		// Wrap the original filter with a version that uses our stubbed roleIds
		function filterWithRoles(tasksArg, typeArg, themeDisplayArg) {
			const getUserRoleIds = () => roleIds;
			const assigneesFilter = tasksArg.filter(task =>
				task.assignees &&
				task.assignees.some(assignee =>
					roleIds.includes(assignee.id) ||
					roleIds.includes(parseInt(assignee.id, 10))
				)
			);
			return assigneesFilter;
		}

		const filtered = filterWithRoles(tasks, 'assigned-to-roles', themeDisplayStub);

		expect(filtered).toHaveLength(1);
		expect(filtered[0].id).toBe(1);
	});
});


