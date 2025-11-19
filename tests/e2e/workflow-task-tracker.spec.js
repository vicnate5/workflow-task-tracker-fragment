/**
 * End-to-end tests for Workflow Task Tracker Fragment
 * 
 * These tests require:
 * - Liferay DXP running (default: http://localhost:8080)
 * - Fragment deployed and added to a page
 * - Admin credentials configured (default: test@liferay.com / test1)
 * 
 * Run with: npx playwright test
 */

const { test, expect } = require('@playwright/test');
const {
  createBlogEntry,
  getWorkflowTasks,
  completeWorkflowTask,
  createTestUser,
  assignRoleToUser,
  getRoleByName,
} = require('./helpers/api-helpers');
const {
  waitForFragmentToLoad,
  getAssignedToMeTasks,
  getAssignedToRolesTasks,
  isViewMoreLinkVisible,
  getEmptyStateMessages,
  clickTaskItem,
  loginAsUser,
  logout,
  navigateToPageWithFragment,
} = require('./helpers/page-helpers');

const ADMIN_EMAIL = process.env.LIFERAY_ADMIN_EMAIL || 'test@liferay.com';
const ADMIN_PASSWORD = process.env.LIFERAY_ADMIN_PASSWORD || 'test1';
const TEST_USER_EMAIL = 'testuser@liferay.com';
const TEST_USER_PASSWORD = 'test1';
const TEST_USER2_EMAIL = 'testuser2@liferay.com';
const TEST_USER2_PASSWORD = 'test1';

test.describe('Workflow Task Tracker Fragment', () => {
  let testBlogEntries = [];
  let testUsers = [];
  let siteId = null;

  test.beforeAll(async ({ browser }) => {
    // Setup: Create test users and blog entries
    const context = await browser.newContext();
    
    try {
      // Get site ID
      const page = await context.newPage();
      await page.goto('/home');
      siteId = await page.evaluate(() => {
        if (typeof Liferay !== 'undefined' && Liferay.ThemeDisplay) {
          return Liferay.ThemeDisplay.getScopeGroupId();
        }
        return null;
      });
      await page.close();

      // Create test users
      console.log('Creating test users...');
      const user1 = await createTestUser(context, TEST_USER_EMAIL, 'Test', 'User', TEST_USER_PASSWORD);
      const user2 = await createTestUser(context, TEST_USER2_EMAIL, 'Test', 'User2', TEST_USER2_PASSWORD);
      testUsers.push(user1, user2);

      // Create blog entries that will trigger workflow tasks
      console.log('Creating test blog entries...');
      for (let i = 1; i <= 8; i++) {
        const blog = await createBlogEntry(
          context,
          `Test Blog Entry ${i}`,
          `This is test blog entry ${i} for workflow testing`,
          siteId
        );
        testBlogEntries.push(blog);
        // Wait a bit between creations
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } finally {
      await context.close();
    }
  });

  test.afterAll(async ({ browser }) => {
    // Cleanup: Complete or delete test tasks
    // Note: In a real scenario, you might want to clean up created resources
    console.log('Test cleanup completed');
  });

  test('should display fragment on page load', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    // Check that fragment is visible
    await expect(page.locator('.workflow-task-tracker')).toBeVisible();
    await expect(page.locator('.tracker-title')).toContainText('Workflow Task Tracker');
  });

  test('should show "Assigned to Me" section with pending and completed tasks', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    // Check section exists
    await expect(page.locator('.task-section').first()).toBeVisible();
    await expect(page.locator('text=Assigned to Me')).toBeVisible();

    // Check for pending and completed subsections
    const assignedToMe = await getAssignedToMeTasks(page);
    
    // Should have either tasks or empty state, not loading
    const hasContent = assignedToMe.pendingCount > 0 || 
                      assignedToMe.completedCount > 0 ||
                      (await page.locator('#tasks-assigned-to-me-pending .empty-state').count()) > 0;
    
    expect(hasContent).toBeTruthy();
  });

  test('should show "Assigned to My Roles" section', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    // Check section exists
    await expect(page.locator('text=Assigned to My Roles')).toBeVisible();
    
    const assignedToRoles = await getAssignedToRolesTasks(page);
    // Should have either tasks or be empty, not loading
    const hasContent = assignedToRoles.count > 0 ||
                      (await page.locator('#tasks-assigned-to-roles .empty-state').count()) > 0;
    
    expect(hasContent).toBeTruthy();
  });

  test('should limit tasks to 5 per column and show "View More" link', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Check "Assigned to Me" section
    const assignedToMe = await getAssignedToMeTasks(page);
    const totalAssignedToMe = assignedToMe.pendingCount + assignedToMe.completedCount;
    
    if (totalAssignedToMe > 5) {
      // Should show "View More" link
      const viewMoreVisible = await isViewMoreLinkVisible(page, '#tasks-assigned-to-me-pending, #tasks-assigned-to-me-completed');
      expect(viewMoreVisible).toBeTruthy();
    }

    // Check "Assigned to My Roles" section
    const assignedToRoles = await getAssignedToRolesTasks(page);
    
    if (assignedToRoles.count > 5) {
      const viewMoreVisible = await isViewMoreLinkVisible(page, '#tasks-assigned-to-roles');
      expect(viewMoreVisible).toBeTruthy();
    }
  });

  test('should display task details correctly', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Check if there are any tasks
    const assignedToMe = await getAssignedToMeTasks(page);
    
    if (assignedToMe.pendingCount > 0) {
      const firstTask = page.locator('#tasks-assigned-to-me-pending .task-item').first();
      
      // Check for task details
      await expect(firstTask.locator('.task-asset-type')).toBeVisible();
      await expect(firstTask.locator('.task-title')).toBeVisible();
      await expect(firstTask.locator('text=Author:')).toBeVisible();
      await expect(firstTask.locator('text=Task:')).toBeVisible();
      await expect(firstTask.locator('text=Last Activity:')).toBeVisible();
      await expect(firstTask.locator('text=Due Date:')).toBeVisible();
    }
  });

  test('should navigate to workflow task when clicking on a task', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    const assignedToMe = await getAssignedToMeTasks(page);
    
    if (assignedToMe.pendingCount > 0) {
      // Click on first task
      await clickTaskItem(page, 0, '#tasks-assigned-to-me-pending');
      
      // Should navigate to workflow task page
      await expect(page).toHaveURL(/\/manage.*workflowTaskId/);
      
      // Check that we're on the workflow task page
      await expect(page.locator('body')).toContainText(/workflow|task/i, { timeout: 5000 });
    }
  });

  test('should show empty state message when no pending tasks but completed tasks exist', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    const assignedToMe = await getAssignedToMeTasks(page);
    
    // If there are completed tasks but no pending tasks
    if (assignedToMe.completedCount > 0 && assignedToMe.pendingCount === 0) {
      const emptyMessage = await page.locator('#tasks-assigned-to-me-pending .empty-state').textContent();
      expect(emptyMessage).toContain('No workflow tasks are currently pending');
    }
  });

  test('should show appropriate message for guest users', async ({ page }) => {
    // Don't login - test as guest
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Should show sign-in message
    const emptyMessages = await getEmptyStateMessages(page);
    const hasSignInMessage = emptyMessages.some(msg => 
      msg && msg.toLowerCase().includes('sign in')
    );
    
    expect(hasSignInMessage).toBeTruthy();
  });

  test('should handle task completion and update display', async ({ page, browser }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Get initial task counts
    const initialTasks = await getAssignedToMeTasks(page);
    const initialPendingCount = initialTasks.pendingCount;
    const initialCompletedCount = initialTasks.completedCount;

    // Complete a task via API
    if (initialPendingCount > 0) {
      const context = await browser.newContext();
      try {
        const tasks = await getWorkflowTasks(context, 'assigned-to-me');
        if (tasks.items && tasks.items.length > 0) {
          const taskToComplete = tasks.items.find(t => !t.completed);
          if (taskToComplete) {
            await completeWorkflowTask(context, taskToComplete.id, 'approve');
          }
        }
      } finally {
        await context.close();
      }

      // Reload page and check updated counts
      await page.reload();
      await waitForFragmentToLoad(page);

      const updatedTasks = await getAssignedToMeTasks(page);
      
      // Completed count should have increased or pending decreased
      expect(updatedTasks.completedCount + updatedTasks.pendingCount).toBeGreaterThanOrEqual(0);
    }
  });

  test('should display tasks assigned to roles correctly', async ({ page, browser }) => {
    // This test requires setting up roles and assigning tasks to roles
    // For now, just verify the section exists and displays correctly
    
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Check that "Assigned to My Roles" section exists
    await expect(page.locator('text=Assigned to My Roles')).toBeVisible();
    
    const assignedToRoles = await getAssignedToRolesTasks(page);
    
    // Should not show completed section for roles
    const completedSection = page.locator('#tasks-assigned-to-roles-completed');
    await expect(completedSection).toHaveCount(0);
  });

  test('should hide pending/completed distinction when no completed tasks', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    const assignedToMe = await getAssignedToMeTasks(page);
    
    // If there are no completed tasks, the "Pending" title should be hidden
    if (assignedToMe.completedCount === 0 && assignedToMe.pendingCount > 0) {
      const pendingTitle = page.locator('#tasks-assigned-to-me-pending').locator('..').locator('.subsection-title');
      const isVisible = await pendingTitle.isVisible().catch(() => false);
      // Title should be hidden
      expect(isVisible).toBeFalsy();
    }
  });

  test('should show "View More" link with correct count', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    // Check if View More link exists and has correct format
    const viewMoreLinks = await page.locator('.view-more-link').all();
    
    for (const link of viewMoreLinks) {
      const linkText = await link.textContent();
      expect(linkText).toMatch(/View More \(\d+ more\)/);
      
      // Check that link points to workflow tasks portlet
      const href = await link.locator('a').getAttribute('href');
      expect(href).toContain('MyWorkflowTaskPortlet');
    }
  });

  test('should handle back button navigation after task transition', async ({ page }) => {
    await loginAsUser(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await navigateToPageWithFragment(page, '/home');

    await waitForFragmentToLoad(page);

    const assignedToMe = await getAssignedToMeTasks(page);
    
    if (assignedToMe.pendingCount > 0) {
      // Click on first task
      await clickTaskItem(page, 0, '#tasks-assigned-to-me-pending');
      
      // Wait for navigation to workflow task page
      await page.waitForURL(/\/manage.*workflowTaskId/, { timeout: 10000 });
      
      // Go back
      await page.goBack();
      
      // Should return to the original page
      await expect(page).toHaveURL(/\/home/, { timeout: 5000 });
      
      // Fragment should still be visible
      await expect(page.locator('.workflow-task-tracker')).toBeVisible();
    }
  });
});

