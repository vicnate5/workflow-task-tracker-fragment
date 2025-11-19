# End-to-End Tests for Workflow Task Tracker Fragment

This directory contains Playwright-based end-to-end tests for the Workflow Task Tracker fragment.

## Prerequisites

1. **Liferay DXP Running**: The tests require a running Liferay DXP instance
   - Default URL: `http://localhost:8080`
   - Can be configured via `LIFERAY_URL` environment variable

2. **Fragment Deployed**: The fragment must be deployed and added to a page (default: `/home`)

3. **Admin Credentials**: Default admin credentials are `test@liferay.com` / `test1`
   - Can be configured via environment variables:
     - `LIFERAY_ADMIN_EMAIL`
     - `LIFERAY_ADMIN_PASSWORD`

## Installation

Install Playwright browsers (first time only):

```bash
npx playwright install
```

## Running Tests

### Run all tests:
```bash
npm run test:e2e
```

### Run tests in headed mode (see browser):
```bash
npm run test:e2e:headed
```

### Run tests with UI mode (interactive):
```bash
npm run test:e2e:ui
```

### Run tests in debug mode:
```bash
npm run test:e2e:debug
```

### Run specific test file:
```bash
npx playwright test workflow-task-tracker.spec.js
```

## Test Scenarios

The test suite covers the following scenarios:

1. **Fragment Display**
   - Fragment loads and displays correctly
   - All sections are visible

2. **Task Display**
   - "Assigned to Me" section shows pending and completed tasks
   - "Assigned to My Roles" section displays correctly
   - Task details are shown (asset type, title, author, task name, dates)

3. **Task Limits**
   - Maximum 5 tasks per column
   - "View More" link appears when there are more than 5 tasks
   - Combined limit of 5 for pending + completed in "Assigned to Me"

4. **Empty States**
   - Shows appropriate message when no pending tasks but completed tasks exist
   - Shows sign-in message for guest users
   - Hides pending/completed distinction when no completed tasks

5. **Navigation**
   - Clicking a task navigates to workflow task page
   - Back button works correctly after task transitions
   - "View More" link navigates to My Workflow Tasks portlet

6. **Task Management**
   - Task completion updates the display
   - Tasks assigned to roles display correctly

## Configuration

### Environment Variables

- `LIFERAY_URL`: Liferay instance URL (default: `http://localhost:8080`)
- `LIFERAY_ADMIN_EMAIL`: Admin email (default: `test@liferay.com`)
- `LIFERAY_ADMIN_PASSWORD`: Admin password (default: `test1`)

### Playwright Configuration

See `playwright.config.js` in the project root for configuration options.

## Test Helpers

### API Helpers (`helpers/api-helpers.js`)
- `createBlogEntry()`: Create blog entries that trigger workflow tasks
- `getWorkflowTasks()`: Get workflow tasks via API
- `completeWorkflowTask()`: Complete a workflow task
- `createTestUser()`: Create test users
- `assignRoleToUser()`: Assign roles to users

### Page Helpers (`helpers/page-helpers.js`)
- `waitForFragmentToLoad()`: Wait for fragment to finish loading
- `getAssignedToMeTasks()`: Get tasks from "Assigned to Me" section
- `getAssignedToRolesTasks()`: Get tasks from "Assigned to My Roles" section
- `isViewMoreLinkVisible()`: Check if "View More" link is visible
- `clickTaskItem()`: Click on a task item
- `loginAsUser()`: Login as a specific user
- `navigateToPageWithFragment()`: Navigate to page with fragment

## Troubleshooting

### Tests fail with timeout errors
- Ensure Liferay is running and accessible
- Check that the fragment is deployed and added to the test page
- Verify admin credentials are correct

### Tests fail with authentication errors
- Check that admin credentials are correct
- Ensure the test user has necessary permissions

### Tests fail to find elements
- Ensure the fragment is properly deployed
- Check that the page path is correct (default: `/home`)
- Verify the fragment is added to the page

## Writing New Tests

1. Add test cases to `workflow-task-tracker.spec.js`
2. Use helper functions from `helpers/` directory
3. Follow Playwright best practices for element selection and waiting
4. Use `test.beforeAll()` and `test.afterAll()` for setup/teardown

## CI/CD Integration

These tests can be integrated into CI/CD pipelines. Example GitHub Actions workflow:

```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
        env:
          LIFERAY_URL: ${{ secrets.LIFERAY_URL }}
          LIFERAY_ADMIN_EMAIL: ${{ secrets.LIFERAY_ADMIN_EMAIL }}
          LIFERAY_ADMIN_PASSWORD: ${{ secrets.LIFERAY_ADMIN_PASSWORD }}
```

