/**
 * API helper functions for creating workflow tasks and managing test data
 */

const LIFERAY_URL = process.env.LIFERAY_URL || 'http://localhost:8080';
const ADMIN_EMAIL = process.env.LIFERAY_ADMIN_EMAIL || 'test@liferay.com';
const ADMIN_PASSWORD = process.env.LIFERAY_ADMIN_PASSWORD || 'test1';

/**
 * Get authentication headers for API requests
 * Uses Playwright's request context which automatically handles cookies
 */
async function getAuthHeaders(context) {
  // Login via page to set cookies in context
  const page = await context.newPage();
  try {
    await page.goto(`${LIFERAY_URL}/c/portal/login`);
    await page.fill('input[name="_com_liferay_login_web_portlet_LoginPortlet_login"]', ADMIN_EMAIL);
    await page.fill('input[name="_com_liferay_login_web_portlet_LoginPortlet_password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/home/, { timeout: 10000 });
  } finally {
    await page.close();
  }
  
  // Return headers - cookies are automatically handled by Playwright's request context
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

/**
 * Create a blog entry that will trigger a workflow
 */
async function createBlogEntry(context, title, content, siteId = null) {
  const headers = await getAuthHeaders(context);
  
  // Get site ID if not provided
  if (!siteId) {
    const page = await context.newPage();
    try {
      await page.goto(`${LIFERAY_URL}/home`);
      const siteIdMatch = await page.evaluate(() => {
        if (typeof Liferay !== 'undefined' && Liferay.ThemeDisplay) {
          return Liferay.ThemeDisplay.getScopeGroupId();
        }
        return null;
      });
      siteId = siteIdMatch;
    } finally {
      await page.close();
    }
  }

  // Use page context for API calls to maintain authentication
  const page = await context.newPage();
  try {
    const response = await page.request.post(
      `${LIFERAY_URL}/o/headless-delivery/v1.0/sites/${siteId}/blog-postings`,
      {
        headers,
        data: {
          headline: title,
          articleBody: content || `Content for ${title}`,
        },
      }
    );
    
    if (!response.ok()) {
      const text = await response.text();
      throw new Error(`Failed to create blog entry: ${response.status()} - ${text}`);
    }

    return await response.json();
  } finally {
    await page.close();
  }
}

/**
 * Get workflow tasks assigned to a user
 */
async function getWorkflowTasks(context, endpoint = 'assigned-to-me') {
  const headers = await getAuthHeaders(context);
  const page = await context.newPage();
  
  try {
    const response = await page.request.get(
      `${LIFERAY_URL}/o/headless-admin-workflow/v1.0/workflow-tasks/${endpoint}`,
      {
        headers,
      }
    );

    if (!response.ok()) {
      const text = await response.text();
      throw new Error(`Failed to get workflow tasks: ${response.status()} - ${text}`);
    }

    return await response.json();
  } finally {
    await page.close();
  }
}

/**
 * Complete a workflow task (approve/reject)
 */
async function completeWorkflowTask(context, taskId, transitionName = 'approve') {
  const headers = await getAuthHeaders(context);
  const page = await context.newPage();
  
  try {
    // First assign the task to the current user
    const assignResponse = await page.request.post(
      `${LIFERAY_URL}/o/headless-admin-workflow/v1.0/workflow-tasks/${taskId}/assign-to-me`,
      {
        headers,
      }
    );

    if (!assignResponse.ok()) {
      const text = await assignResponse.text();
      throw new Error(`Failed to assign task: ${assignResponse.status()} - ${text}`);
    }

    // Now complete the task
    const completeResponse = await page.request.post(
      `${LIFERAY_URL}/o/headless-admin-workflow/v1.0/workflow-tasks/${taskId}/transition`,
      {
        headers,
        data: {
          transitionName: transitionName,
          comment: 'Test completion',
        },
      }
    );

    if (!completeResponse.ok()) {
      const text = await completeResponse.text();
      throw new Error(`Failed to complete task: ${completeResponse.status()} - ${text}`);
    }

    return await completeResponse.json();
  } finally {
    await page.close();
  }
}

/**
 * Create a test user
 */
async function createTestUser(context, email, firstName, lastName, password = 'test') {
  const headers = await getAuthHeaders(context);
  const page = await context.newPage();
  
  try {
    const response = await page.request.post(
      `${LIFERAY_URL}/o/headless-admin-user/v1.0/user-accounts`,
      {
        headers,
        data: {
          emailAddress: email,
          firstName: firstName,
          lastName: lastName,
          password: password,
        },
      }
    );

    if (!response.ok()) {
      const text = await response.text();
      // User might already exist, try to get it
      if (response.status() === 409) {
        const getResponse = await page.request.get(
          `${LIFERAY_URL}/o/headless-admin-user/v1.0/user-accounts/by-email-address/${encodeURIComponent(email)}`,
          { headers }
        );
        if (getResponse.ok()) {
          return await getResponse.json();
        }
      }
      throw new Error(`Failed to create user: ${response.status()} - ${text}`);
    }

    return await response.json();
  } finally {
    await page.close();
  }
}

/**
 * Assign a role to a user
 */
async function assignRoleToUser(context, userId, roleId) {
  const headers = await getAuthHeaders(context);
  const page = await context.newPage();
  
  try {
    const response = await page.request.post(
      `${LIFERAY_URL}/o/headless-admin-user/v1.0/user-accounts/${userId}/roles/${roleId}`,
      {
        headers,
      }
    );

    if (!response.ok()) {
      const text = await response.text();
      throw new Error(`Failed to assign role: ${response.status()} - ${text}`);
    }

    return await response.json();
  } finally {
    await page.close();
  }
}

/**
 * Get role by name
 */
async function getRoleByName(context, roleName) {
  const headers = await getAuthHeaders(context);
  const page = await context.newPage();
  
  try {
    const response = await page.request.get(
      `${LIFERAY_URL}/o/headless-admin-user/v1.0/roles?filter=name eq '${roleName}'`,
      {
        headers,
      }
    );

    if (!response.ok()) {
      const text = await response.text();
      throw new Error(`Failed to get role: ${response.status()} - ${text}`);
    }

    const data = await response.json();
    return data.items && data.items.length > 0 ? data.items[0] : null;
  } finally {
    await page.close();
  }
}

module.exports = {
  createBlogEntry,
  getWorkflowTasks,
  completeWorkflowTask,
  createTestUser,
  assignRoleToUser,
  getRoleByName,
  getAuthHeaders,
};

