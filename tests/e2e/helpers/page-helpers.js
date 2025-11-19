/**
 * Page helper functions for interacting with the fragment
 */

/**
 * Wait for the fragment to load and tasks to be displayed
 */
async function waitForFragmentToLoad(page) {
  // Wait for the fragment container
  await page.waitForSelector('.workflow-task-tracker', { timeout: 10000 });
  
  // Wait for loading to complete (either tasks appear or empty state)
  await page.waitForFunction(() => {
    const loadingStates = document.querySelectorAll('.loading-state');
    return loadingStates.length === 0 || 
           document.querySelectorAll('.task-item, .empty-state, .error-state').length > 0;
  }, { timeout: 15000 });
}

/**
 * Get tasks from the "Assigned to Me" section
 */
async function getAssignedToMeTasks(page) {
  const pendingSection = await page.locator('#tasks-assigned-to-me-pending');
  const completedSection = await page.locator('#tasks-assigned-to-me-completed');
  
  const pendingTasks = await pendingSection.locator('.task-item').all();
  const completedTasks = await completedSection.locator('.task-item').all();
  
  return {
    pending: pendingTasks,
    completed: completedTasks,
    pendingCount: pendingTasks.length,
    completedCount: completedTasks.length,
  };
}

/**
 * Get tasks from the "Assigned to My Roles" section
 */
async function getAssignedToRolesTasks(page) {
  const section = await page.locator('#tasks-assigned-to-roles');
  const tasks = await section.locator('.task-item').all();
  
  return {
    tasks,
    count: tasks.length,
  };
}

/**
 * Check if "View More" link is visible
 */
async function isViewMoreLinkVisible(page, section) {
  const viewMoreLink = await page.locator(`${section} .view-more-link`);
  return await viewMoreLink.isVisible();
}

/**
 * Get the text content of empty state messages
 */
async function getEmptyStateMessages(page) {
  const emptyStates = await page.locator('.empty-state').all();
  const messages = [];
  for (const state of emptyStates) {
    messages.push(await state.textContent());
  }
  return messages;
}

/**
 * Click on a task item
 */
async function clickTaskItem(page, taskIndex, section = '#tasks-assigned-to-me-pending') {
  const taskItems = await page.locator(`${section} .task-item`).all();
  if (taskIndex >= 0 && taskIndex < taskItems.length) {
    await taskItems[taskIndex].click();
    await page.waitForTimeout(1000); // Wait for navigation
  }
}

/**
 * Login as a specific user
 */
async function loginAsUser(page, email, password) {
  await page.goto('/c/portal/login');
  await page.fill('input[name="_com_liferay_login_web_portlet_LoginPortlet_login"]', email);
  await page.fill('input[name="_com_liferay_login_web_portlet_LoginPortlet_password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/home/, { timeout: 10000 });
}

/**
 * Logout current user
 */
async function logout(page) {
  await page.goto('/c/portal/logout');
  await page.waitForTimeout(1000);
}

/**
 * Navigate to a page with the fragment
 */
async function navigateToPageWithFragment(page, pagePath = '/home') {
  await page.goto(pagePath);
  await waitForFragmentToLoad(page);
}

module.exports = {
  waitForFragmentToLoad,
  getAssignedToMeTasks,
  getAssignedToRolesTasks,
  isViewMoreLinkVisible,
  getEmptyStateMessages,
  clickTaskItem,
  loginAsUser,
  logout,
  navigateToPageWithFragment,
};

