/**
 * Workflow Task Tracker Fragment JavaScript
 * Fetches and displays workflow tasks assigned to the user and their roles
 */

(function() {
	'use strict';

	// Initialize when DOM is ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

	function init() {
		const trackers = document.querySelectorAll('.workflow-task-tracker');
		
		trackers.forEach(function(tracker) {
			loadWorkflowTasks(tracker);
		});
	}

	function loadWorkflowTasks(tracker) {
		const assignedToMePendingContainer = tracker.querySelector('#tasks-assigned-to-me-pending');
		const assignedToMeCompletedContainer = tracker.querySelector('#tasks-assigned-to-me-completed');
		const assignedToMePendingSubsection = assignedToMePendingContainer ? assignedToMePendingContainer.closest('.task-subsection') : null;
		const assignedToMeCompletedSubsection = assignedToMeCompletedContainer ? assignedToMeCompletedContainer.closest('.task-subsection') : null;
		const assignedToRolesContainer = tracker.querySelector('#tasks-assigned-to-roles');

		// Load tasks assigned to me (both pending and completed)
		loadTasks('assigned-to-me', assignedToMePendingContainer, assignedToMeCompletedContainer, assignedToMePendingSubsection, assignedToMeCompletedSubsection);

		// Load tasks assigned to my roles (only pending, no completed section)
		loadTasks('assigned-to-roles', assignedToRolesContainer, null, null, null);
	}

	function loadTasks(type, pendingContainer, completedContainer, pendingSubsection, completedSubsection) {
		// For "assigned-to-roles", only pendingContainer is provided
		if (!pendingContainer) return;

		// Get Liferay context
		const themeDisplay = Liferay.ThemeDisplay;
		if (!themeDisplay) {
			showError(pendingContainer, 'Liferay context not available');
			if (completedContainer) {
				showError(completedContainer, 'Liferay context not available');
			}
			return;
		}

		// Check if user is a guest (not signed in)
		// In Liferay, guests have userId of 0 or are not signed in
		const isGuest = !themeDisplay.isSignedIn() || !themeDisplay.getUserId() || themeDisplay.getUserId() === '0' || parseInt(themeDisplay.getUserId()) === 0;
		if (isGuest) {
			showEmpty(pendingContainer, 'Please sign in to view your workflow tasks.');
			showEmpty(completedContainer, 'Please sign in to view your workflow tasks.');
			return;
		}

		// Base API URL (note: server base already includes /o/headless-admin-workflow)
		const serverBaseURL = '/o/headless-admin-workflow';

		// Choose the correct endpoint based on the requested section
		let apiPath;

		if (type === 'assigned-to-me') {
			// GET /v1.0/workflow-tasks/assigned-to-me
			apiPath = '/v1.0/workflow-tasks/assigned-to-me';
		}
		else if (type === 'assigned-to-roles') {
			// GET /v1.0/workflow-tasks/assigned-to-my-roles
			apiPath = '/v1.0/workflow-tasks/assigned-to-my-roles';
		}
		else {
			showError(pendingContainer, 'Unknown task type');
			if (completedContainer) {
				showError(completedContainer, 'Unknown task type');
			}
			return;
		}

		const apiURL = serverBaseURL + apiPath;

		// Basic pagination and nested fields
		const params = new URLSearchParams();
		params.append('page', '1');
		params.append('pageSize', '20');
		params.append('nestedFields', 'workflowInstance');

		const fullURL = apiURL + '?' + params.toString();

		// Debug logging
		console.log('Fetching workflow tasks from:', fullURL);

		// Use Liferay.Util.fetch if available, otherwise use standard fetch
		const fetchFunction = (Liferay.Util && Liferay.Util.fetch) || fetch;

		fetchFunction(fullURL, {
			method: 'GET',
			headers: {
				'Accept': 'application/json',
				'Content-Type': 'application/json'
			},
			credentials: 'include'
		})
			.then(function(response) {
				console.log('Response status:', response.status, response.statusText);

				if (!response.ok) {
					return response.text().then(function(text) {
						console.error('API Error Response:', text);
						throw new Error('Failed to fetch workflow tasks: ' + response.status + ' - ' + text.substring(0, 200));
					});
				}

				return response.json();
			})
			.then(function(data) {
				console.log('API Response data:', data);

				const tasks = data.items || [];
				// If no tasks, show friendly message instead of error
				if (!tasks || tasks.length === 0) {
					showEmpty(pendingContainer, 'No workflow tasks are currently assigned.');
					// Hide completed subsection when there are no tasks at all
					if (completedSubsection) {
						completedSubsection.style.display = 'none';
					}
					// Hide pending subsection title when there are no tasks
					if (pendingSubsection) {
						const pendingTitle = pendingSubsection.querySelector('.subsection-title');
						if (pendingTitle) {
							pendingTitle.style.display = 'none';
						}
					}
				} else {
					// For "assigned-to-roles", show all tasks (no completed section)
					if (type === 'assigned-to-roles' || !completedContainer) {
						displayTasks(pendingContainer, tasks, true, type);
					} else {
						// For "assigned-to-me", separate by completed status
						const pendingTasks = tasks.filter(function(task) {
							return !task.completed;
						});
						const completedTasks = tasks.filter(function(task) {
							return task.completed === true;
						});
						
						// Hide completed subsection if no completed tasks
						if (completedTasks.length === 0 && completedSubsection) {
							completedSubsection.style.display = 'none';
						} else if (completedSubsection) {
							completedSubsection.style.display = 'block';
						}
						
					// Hide pending subsection title if no completed tasks (show all in one list)
					if (completedTasks.length === 0 && pendingSubsection) {
						const pendingTitle = pendingSubsection.querySelector('.subsection-title');
						if (pendingTitle) {
							pendingTitle.style.display = 'none';
						}
						// Show all tasks in pending container (with 5 limit)
						displayTasks(pendingContainer, tasks, true, type);
						// Don't show empty state in completed container, subsection is already hidden
					} else {
							// Show pending and completed separately with combined limit of 5
							if (pendingSubsection) {
								const pendingTitle = pendingSubsection.querySelector('.subsection-title');
								if (pendingTitle) {
									pendingTitle.style.display = 'block';
								}
							}
							
							// Apply combined limit of 5 tasks total across both sections
							const maxTotalTasks = 5;
							const totalTasks = pendingTasks.length + completedTasks.length;
							const hasMoreTotal = totalTasks > maxTotalTasks;
							
							// Prioritize pending tasks, then completed
							let pendingToShow = pendingTasks.slice(0, maxTotalTasks);
							let completedToShow = [];
							let remainingSlots = maxTotalTasks - pendingToShow.length;
							
							if (remainingSlots > 0) {
								completedToShow = completedTasks.slice(0, remainingSlots);
							}
							
							// Determine which section should show "View More"
							// If pending has overflow, show on pending; otherwise if total has overflow, show on completed
							const showViewMoreOnPending = hasMoreTotal && pendingTasks.length > maxTotalTasks;
							const showViewMoreOnCompleted = hasMoreTotal && pendingTasks.length <= maxTotalTasks && completedTasks.length > 0;
							
							// Hide completed section if pending overflows (all 5 slots go to pending)
							if (pendingTasks.length > maxTotalTasks && completedSubsection) {
								completedSubsection.style.display = 'none';
							} else if (completedSubsection) {
								completedSubsection.style.display = 'block';
							}
							
							// Display with individual limits disabled, but track total for "View More"
							// Show empty message for pending if no pending tasks but there are completed tasks
							if (pendingToShow.length === 0 && completedToShow.length > 0) {
								showEmpty(pendingContainer, 'No workflow tasks are currently pending.');
							} else {
								displayTasksWithLimit(pendingContainer, pendingToShow, showViewMoreOnPending, type, totalTasks, maxTotalTasks);
							}
							// Only display completed if pending doesn't overflow
							if (pendingTasks.length <= maxTotalTasks) {
								displayTasksWithLimit(completedContainer, completedToShow, showViewMoreOnCompleted, type, totalTasks, maxTotalTasks);
							}
						}
					}
				}
			})
			.catch(function(error) {
				console.error('Error loading workflow tasks:', error);
				
				// Check if user is guest - show friendly message
				// In Liferay, guests have userId of 0 or are not signed in
				const isGuest = !themeDisplay.isSignedIn() || !themeDisplay.getUserId() || themeDisplay.getUserId() === '0' || parseInt(themeDisplay.getUserId()) === 0;
				if (isGuest) {
					showEmpty(pendingContainer, 'Please sign in to view your workflow tasks.');
					if (completedContainer) {
						showEmpty(completedContainer, 'Please sign in to view your workflow tasks.');
					}
					return;
				}
				
				// Only show error for actual failures, not empty results
				// If it's a 404 or empty response, show friendly message
				if (error.message && (error.message.includes('404') || error.message.includes('NOT_FOUND'))) {
					showEmpty(pendingContainer, 'No workflow tasks are currently assigned.');
					// Hide completed subsection when there are no tasks at all
					if (completedSubsection) {
						completedSubsection.style.display = 'none';
					}
					// Hide pending subsection title when there are no tasks
					if (pendingSubsection) {
						const pendingTitle = pendingSubsection.querySelector('.subsection-title');
						if (pendingTitle) {
							pendingTitle.style.display = 'none';
						}
					}
				} else if (error.message && (error.message.includes('401') || error.message.includes('403') || error.message.includes('Unauthorized') || error.message.includes('Forbidden'))) {
					// Authentication/authorization errors - likely guest user
					showEmpty(pendingContainer, 'Please sign in to view your workflow tasks.');
					if (completedContainer) {
						showEmpty(completedContainer, 'Please sign in to view your workflow tasks.');
					}
				} else {
					showError(pendingContainer, 'Failed to load tasks. Please check console for details.');
					if (completedContainer) {
						showError(completedContainer, 'Failed to load tasks. Please check console for details.');
					}
				}
			});
	}

	function tryAlternativeEndpoint(type, pendingContainer, completedContainer, pendingSubsection, completedSubsection, themeDisplay) {
		const baseURL = themeDisplay.getPathContext() || '';
		
		// Try using assigneeIds as query parameter instead of filter
		const apiURL = baseURL + '/o/headless-admin-workflow/v1.0/workflow-tasks';
		const params = new URLSearchParams();
		
		if (type === 'assigned-to-me') {
			// Try with assigneeIds as direct parameter
			params.append('assigneeIds', themeDisplay.getUserId());
		} else if (type === 'assigned-to-roles') {
			const roleIds = getUserRoleIds();
			if (roleIds && roleIds.length > 0) {
				roleIds.forEach(function(roleId) {
					params.append('roleIds', roleId);
				});
			} else {
				return Promise.reject(new Error('No roles assigned'));
			}
		}

		// Don't use status filter, just get all tasks
		params.append('pageSize', '20');
		params.append('page', '1');

		const fullURL = apiURL + '?' + params.toString();
		console.log('Trying alternative endpoint:', fullURL);

		const fetchFunction = (Liferay.Util && Liferay.Util.fetch) || fetch;
		
		return fetchFunction(fullURL, {
			method: 'GET',
			headers: {
				'Accept': 'application/json',
				'Content-Type': 'application/json'
			},
			credentials: 'include'
		})
		.then(function(response) {
			console.log('Alternative endpoint response status:', response.status);
			
			if (!response.ok) {
				return response.text().then(function(text) {
					console.error('Alternative endpoint error:', text);
					// Try one more time without any filters - just get all tasks and filter client-side
					return tryGetAllTasks(type, pendingContainer, completedContainer, pendingSubsection, completedSubsection, themeDisplay);
				});
			}
			return response.json();
		})
		.then(function(data) {
			console.log('Alternative endpoint response:', data);
			const tasks = data.items || data.data || (Array.isArray(data) ? data : []);
			
			// Filter tasks client-side if needed
			const filteredTasks = filterTasksByType(tasks, type, themeDisplay);
			if (!filteredTasks || filteredTasks.length === 0) {
				showEmpty(pendingContainer, 'No workflow tasks are currently assigned.');
				// Hide completed subsection when there are no tasks at all
				if (completedSubsection) {
					completedSubsection.style.display = 'none';
				}
				// Hide pending subsection title when there are no tasks
				if (pendingSubsection) {
					const pendingTitle = pendingSubsection.querySelector('.subsection-title');
					if (pendingTitle) {
						pendingTitle.style.display = 'none';
					}
				}
			} else {
				// For "assigned-to-roles", show all tasks (no completed section)
				if (type === 'assigned-to-roles' || !completedContainer) {
					displayTasks(pendingContainer, Array.isArray(filteredTasks) ? filteredTasks : [], true, type);
				} else {
					// For "assigned-to-me", separate by completed status
					const pendingTasks = filteredTasks.filter(function(task) {
						return !task.completed;
					});
					const completedTasks = filteredTasks.filter(function(task) {
						return task.completed === true;
					});
					
					// Hide completed subsection if no completed tasks
					if (completedTasks.length === 0 && completedSubsection) {
						completedSubsection.style.display = 'none';
					} else if (completedSubsection) {
						completedSubsection.style.display = 'block';
					}
					
					// Hide pending subsection title if no completed tasks (show all in one list)
					if (completedTasks.length === 0 && pendingSubsection) {
						const pendingTitle = pendingSubsection.querySelector('.subsection-title');
						if (pendingTitle) {
							pendingTitle.style.display = 'none';
						}
						displayTasks(pendingContainer, Array.isArray(filteredTasks) ? filteredTasks : [], true, type);
						// Don't show empty state in completed container, subsection is already hidden
					} else {
						// Show pending and completed separately with combined limit of 5
						if (pendingSubsection) {
							const pendingTitle = pendingSubsection.querySelector('.subsection-title');
							if (pendingTitle) {
								pendingTitle.style.display = 'block';
							}
						}
						
						// Apply combined limit of 5 tasks total across both sections
						const maxTotalTasks = 5;
						const totalTasks = pendingTasks.length + completedTasks.length;
						const hasMoreTotal = totalTasks > maxTotalTasks;
						
						// Prioritize pending tasks, then completed
						let pendingToShow = pendingTasks.slice(0, maxTotalTasks);
						let completedToShow = [];
						let remainingSlots = maxTotalTasks - pendingToShow.length;
						
						if (remainingSlots > 0) {
							completedToShow = completedTasks.slice(0, remainingSlots);
						}
						
						// Determine which section should show "View More"
						// If pending has overflow, show on pending; otherwise if total has overflow, show on completed
						const showViewMoreOnPending = hasMoreTotal && pendingTasks.length > maxTotalTasks;
						const showViewMoreOnCompleted = hasMoreTotal && pendingTasks.length <= maxTotalTasks && completedTasks.length > 0;
						
						// Hide completed section if pending overflows (all 5 slots go to pending)
						if (pendingTasks.length > maxTotalTasks && completedSubsection) {
							completedSubsection.style.display = 'none';
						} else if (completedSubsection) {
							completedSubsection.style.display = 'block';
						}
						
						// Display with individual limits disabled, but track total for "View More"
						// Show empty message for pending if no pending tasks but there are completed tasks
						const pendingArray = Array.isArray(pendingToShow) ? pendingToShow : [];
						const completedArray = Array.isArray(completedToShow) ? completedToShow : [];
						if (pendingArray.length === 0 && completedArray.length > 0) {
							showEmpty(pendingContainer, 'No workflow tasks are currently pending.');
						} else {
							displayTasksWithLimit(pendingContainer, pendingArray, showViewMoreOnPending, type, totalTasks, maxTotalTasks);
						}
						// Only display completed if pending doesn't overflow
						if (pendingTasks.length <= maxTotalTasks) {
							displayTasksWithLimit(completedContainer, completedArray, showViewMoreOnCompleted, type, totalTasks, maxTotalTasks);
						}
					}
				}
			}
		});
	}

	function tryGetAllTasks(type, pendingContainer, completedContainer, pendingSubsection, completedSubsection, themeDisplay) {
		const baseURL = themeDisplay.getPathContext() || '';
		const apiURL = baseURL + '/o/headless-admin-workflow/v1.0/workflow-tasks';
		const params = new URLSearchParams();
		params.append('pageSize', '100');
		params.append('page', '1');

		const fullURL = apiURL + '?' + params.toString();
		console.log('Trying to get all tasks:', fullURL);

		const fetchFunction = (Liferay.Util && Liferay.Util.fetch) || fetch;
		
		return fetchFunction(fullURL, {
			method: 'GET',
			headers: {
				'Accept': 'application/json',
				'Content-Type': 'application/json'
			},
			credentials: 'include'
		})
		.then(function(response) {
			if (!response.ok) {
				return response.text().then(function(text) {
					throw new Error('Failed to get tasks: ' + response.status + ' - ' + text.substring(0, 100));
				});
			}
			return response.json();
		})
		.then(function(data) {
			const allTasks = data.items || data.data || (Array.isArray(data) ? data : []);
			const filteredTasks = filterTasksByType(allTasks, type, themeDisplay);
			if (!filteredTasks || filteredTasks.length === 0) {
				showEmpty(pendingContainer, 'No workflow tasks are currently assigned.');
				// Hide completed subsection if no tasks at all
				if (completedSubsection) {
					completedSubsection.style.display = 'none';
				}
			} else {
				// Separate tasks by completed status with combined limit of 5
				const pendingTasks = filteredTasks.filter(function(task) {
					return !task.completed;
				});
				const completedTasks = filteredTasks.filter(function(task) {
					return task.completed === true;
				});
				
				// Hide completed subsection if no completed tasks
				if (completedTasks.length === 0 && completedSubsection) {
					completedSubsection.style.display = 'none';
				} else if (completedSubsection) {
					completedSubsection.style.display = 'block';
				}
				
				// Apply combined limit of 5 tasks total across both sections
				const maxTotalTasks = 5;
				const totalTasks = pendingTasks.length + completedTasks.length;
				const hasMoreTotal = totalTasks > maxTotalTasks;
				
				// Prioritize pending tasks, then completed
				let pendingToShow = pendingTasks.slice(0, maxTotalTasks);
				let completedToShow = [];
				let remainingSlots = maxTotalTasks - pendingToShow.length;
				
				if (remainingSlots > 0) {
					completedToShow = completedTasks.slice(0, remainingSlots);
				}
				
				// Determine which section should show "View More"
				// If pending has overflow, show on pending; otherwise if total has overflow, show on completed
				const showViewMoreOnPending = hasMoreTotal && pendingTasks.length > maxTotalTasks;
				const showViewMoreOnCompleted = hasMoreTotal && pendingTasks.length <= maxTotalTasks && completedTasks.length > 0;
				
				// Hide completed section if pending overflows (all 5 slots go to pending)
				if (pendingTasks.length > maxTotalTasks && completedSubsection) {
					completedSubsection.style.display = 'none';
				} else if (completedSubsection) {
					completedSubsection.style.display = 'block';
				}
				
				// Show empty message for pending if no pending tasks but there are completed tasks
				const pendingArray = Array.isArray(pendingToShow) ? pendingToShow : [];
				const completedArray = Array.isArray(completedToShow) ? completedToShow : [];
				if (pendingArray.length === 0 && completedArray.length > 0) {
					showEmpty(pendingContainer, 'No workflow tasks are currently pending.');
				} else {
					displayTasksWithLimit(pendingContainer, pendingArray, showViewMoreOnPending, type, totalTasks, maxTotalTasks);
				}
				// Only display completed if pending doesn't overflow
				if (pendingTasks.length <= maxTotalTasks) {
					displayTasksWithLimit(completedContainer, completedArray, showViewMoreOnCompleted, type, totalTasks, maxTotalTasks);
				}
			}
		});
	}

	function filterTasksByType(tasks, type, themeDisplay) {
		if (!tasks || !Array.isArray(tasks)) return [];
		
		return tasks.filter(function(task) {
			if (type === 'assigned-to-me') {
				// Check if task is assigned to current user
				const assignees = task.assignees || [];
				return assignees.some(function(assignee) {
					return assignee.id === themeDisplay.getUserId() || 
						   assignee.id === parseInt(themeDisplay.getUserId());
				});
			} else if (type === 'assigned-to-roles') {
				// Check if task is assigned to user's roles
				const roleIds = getUserRoleIds();
				const assignees = task.assignees || [];
				return assignees.some(function(assignee) {
					return roleIds.includes(assignee.id) || roleIds.includes(parseInt(assignee.id));
				});
			}
			return false;
		});
	}

	function displayTasks(container, tasks, showViewMore, type) {
		if (!container) return;

		if (!tasks || tasks.length === 0) {
			showEmpty(container, 'No tasks in this category.');
			return;
		}

		// Clear loading state
		container.innerHTML = '';

		// Limit to 5 most recent tasks
		const maxTasks = 5;
		const tasksToShow = tasks.slice(0, maxTasks);
		const hasMore = tasks.length > maxTasks;

		// Create task items
		tasksToShow.forEach(function(task) {
			const taskItem = createTaskItem(task);
			container.appendChild(taskItem);
		});

		// Add "View More" link if there are more tasks
		if (hasMore && showViewMore) {
			const viewMoreLink = document.createElement('div');
			viewMoreLink.className = 'view-more-link';
			const themeDisplay = Liferay.ThemeDisplay;
			const baseURL = themeDisplay ? (themeDisplay.getPathContext() || '') : '';
			const currentURL = window.location.href;
			const encodedBackURL = encodeURIComponent(currentURL);
			const viewMoreURL = baseURL + '/manage?p_p_id=com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet&p_p_lifecycle=0&_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_backURL=' + encodedBackURL;
			
			viewMoreLink.innerHTML = '<a href="' + viewMoreURL + '" class="view-more-button">View More (' + (tasks.length - maxTasks) + ' more)</a>';
			container.appendChild(viewMoreLink);
		}
	}

	function displayTasksWithLimit(container, tasks, showViewMore, type, totalTasks, maxTotalTasks) {
		if (!container) return;

		if (!tasks || tasks.length === 0) {
			// Don't show empty state if this is part of a combined display
			return;
		}

		// Clear loading state
		container.innerHTML = '';

		// Create task items (tasks are already limited)
		tasks.forEach(function(task) {
			const taskItem = createTaskItem(task);
			container.appendChild(taskItem);
		});

		// Add "View More" link only once (on the last container that has tasks)
		if (showViewMore && tasks.length > 0) {
			const viewMoreLink = document.createElement('div');
			viewMoreLink.className = 'view-more-link';
			const themeDisplay = Liferay.ThemeDisplay;
			const baseURL = themeDisplay ? (themeDisplay.getPathContext() || '') : '';
			const currentURL = window.location.href;
			const encodedBackURL = encodeURIComponent(currentURL);
			const viewMoreURL = baseURL + '/manage?p_p_id=com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet&p_p_lifecycle=0&_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_backURL=' + encodedBackURL;
			
			viewMoreLink.innerHTML = '<a href="' + viewMoreURL + '" class="view-more-button">View More (' + (totalTasks - maxTotalTasks) + ' more)</a>';
			container.appendChild(viewMoreLink);
		}
	}

	function createTaskItem(task) {
		const item = document.createElement('div');
		item.className = 'task-item' + (task.completed ? ' task-completed' : '');
		
		// Format dates
		const lastActivityDate = formatDate(task.dateModified || task.dateCreated);
		// Check multiple possible fields for due date (including nested fields)
		const dueDateValue = task.dueDate || 
		                     task.dateDue || 
		                     task.dueDateValue || 
		                     task.dueDateTime || 
		                     task.dateDueDate ||
		                     task.workflowInstance?.dateDue ||
		                     task.workflowInstance?.dueDate;
		
		// Log task object to debug if due date is not found
		if (!dueDateValue) {
			console.debug('Task object (checking for due date):', {
				id: task.id,
				label: task.label,
				availableFields: Object.keys(task).filter(key => key.toLowerCase().includes('due') || key.toLowerCase().includes('date')),
				workflowInstanceFields: task.workflowInstance ? Object.keys(task.workflowInstance).filter(key => key.toLowerCase().includes('due') || key.toLowerCase().includes('date')) : null
			});
		}
		
		const dueDate = dueDateValue ? formatDueDate(dueDateValue) : 'No due date';
		const isOverdue = dueDateValue && new Date(dueDateValue) < new Date();
		const hasNoDueDate = !dueDateValue || dueDate === 'No due date';

		// Get asset information
		const assetType = getAssetTypeLabel(task.objectReviewed?.assetType || task.assetType || 'Unknown');
		const assetTitle = task.objectReviewed?.assetTitle || task.objectReviewed?.title || task.assetTitle || task.name || 'Untitled';
		
		item.innerHTML = `
			<div class="task-item-header">
				<div>
					<div class="task-asset-type">${escapeHtml(assetType)}</div>
					<div class="task-title">${escapeHtml(assetTitle)}</div>
				</div>
			</div>
			<div class="task-meta">
				<div class="task-meta-item">
					<span class="task-meta-label">Task:</span>
					<span class="task-meta-value">${escapeHtml(task.label || task.name || 'N/A')}</span>
				</div>
				<div class="task-meta-item">
					<span class="task-meta-label">Last Activity:</span>
					<span class="task-meta-value">${lastActivityDate}</span>
				</div>
				<div class="task-meta-item">
					<span class="task-meta-label">Due Date:</span>
					<span class="task-meta-value task-due-date ${isOverdue ? 'overdue' : ''} ${hasNoDueDate ? 'no-due-date' : ''}">${dueDate}</span>
				</div>
			</div>
		`;

		// Add click handler to navigate to task
		item.addEventListener('click', function() {
			if (task.id || task.workflowTaskId) {
				const themeDisplay = Liferay.ThemeDisplay;
				const baseURL = themeDisplay.getPathContext() || '';
				const taskId = task.id || task.workflowTaskId;
				
				// Get the current page path (relative) to use as backURL
				// Use pathname + search to get relative path, not full URL
				// Remove leading slash to avoid double-encoding issues
				// This ensures the back button works even after task transitions
				let currentPath = window.location.pathname + (window.location.search || '');
				// Remove leading slash if present, Liferay will add it back
				if (currentPath.startsWith('/')) {
					currentPath = currentPath.substring(1);
				}
				const encodedBackURL = encodeURIComponent(currentPath);
				
				// Navigate to workflow task page - use My Workflow Task portlet
				// Format: /manage?p_p_id=com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet&p_p_lifecycle=0&p_p_state=normal&p_p_mode=view&_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_mvcPath=/edit_workflow_task.jsp&_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_workflowTaskId={taskId}&_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_backURL={backURL}
				const params = new URLSearchParams();
				params.append('p_p_id', 'com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet');
				params.append('p_p_lifecycle', '0');
				params.append('p_p_state', 'normal');
				params.append('p_p_mode', 'view');
				params.append('_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_mvcPath', '/edit_workflow_task.jsp');
				params.append('_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_workflowTaskId', taskId);
				params.append('_com_liferay_portal_workflow_task_web_portlet_MyWorkflowTaskPortlet_backURL', encodedBackURL);
				
				const taskURL = baseURL + '/manage?' + params.toString();
				window.location.href = taskURL;
			}
		});

		return item;
	}

	function getAssetTypeLabel(assetType) {
		const typeMap = {
			'com.liferay.journal.model.JournalArticle': 'Web Content',
			'com.liferay.document.library.kernel.model.DLFileEntry': 'Document',
			'com.liferay.blogs.model.BlogsEntry': 'Blog Entry',
			'com.liferay.wiki.model.WikiPage': 'Wiki Page',
			'com.liferay.portal.kernel.model.User': 'User',
			'com.liferay.portal.kernel.model.Organization': 'Organization'
		};
		return typeMap[assetType] || assetType.split('.').pop() || 'Asset';
	}

	function getUserRoleIds() {
		try {
			const themeDisplay = Liferay.ThemeDisplay;
			if (themeDisplay && themeDisplay.getUserRoles) {
				const roles = themeDisplay.getUserRoles();
				return roles ? roles.map(function(role) { return role.roleId; }) : [];
			}
		} catch (e) {
			console.warn('Could not get user roles:', e);
		}
		return [];
	}

	function formatDate(dateString) {
		if (!dateString) return 'N/A';
		
		try {
			const date = new Date(dateString);
			const now = new Date();
			const diffMs = now - date;
			const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

			if (diffDays === 0) {
				return 'Today';
			} else if (diffDays === 1) {
				return 'Yesterday';
			} else if (diffDays < 7) {
				return diffDays + ' days ago';
			} else {
				return date.toLocaleDateString();
			}
		} catch (e) {
			return dateString;
		}
	}

	function formatDueDate(dateString) {
		if (!dateString) return 'No due date';
		
		try {
			const themeDisplay = Liferay.ThemeDisplay;
			
			// Parse the date string - Liferay API typically returns dates in UTC (ISO format with Z)
			// We need to convert to the user's timezone (from Liferay settings, not browser)
			let date = new Date(dateString);
			
			// Check if date is valid
			if (isNaN(date.getTime())) {
				return 'Invalid date';
			}
			
			// Get user's timezone from Liferay ThemeDisplay
			// Liferay stores dates in UTC but displays them in user's configured timezone
			let timeZone = undefined;
			let locale = 'en-US';
			
			if (themeDisplay) {
				// Get locale
				if (themeDisplay.getLanguageId) {
					const languageId = themeDisplay.getLanguageId();
					locale = languageId.replace('_', '-');
				}
				
				// Try to get timezone from ThemeDisplay
				// Note: ThemeDisplay.getTimeZone() might not be available in JavaScript
				// But we can try to get it from user preferences or use a workaround
				if (themeDisplay.getTimeZone) {
					timeZone = themeDisplay.getTimeZone();
				} else if (themeDisplay.getTimeZoneId) {
					timeZone = themeDisplay.getTimeZoneId();
				}
			}
			
			// If we don't have Liferay timezone, check if the date string has timezone info
			// If it's UTC (ends with Z), JavaScript Date will convert to browser timezone
			// But we want to match Liferay's timezone, which might be different
			// For now, use browser timezone but log for debugging
			if (!timeZone) {
				console.debug('No timezone from ThemeDisplay, using browser timezone. Date:', {
					original: dateString,
					parsedUTC: date.toISOString(),
					parsedLocal: date.toString(),
					browserTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone
				});
			}
			
			const now = new Date();
			
			// Reset time to midnight for accurate day comparison (using local timezone)
			const dateMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
			const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			const diffMs = dateMidnight - nowMidnight;
			const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

			// Format time using user's locale and timezone
			// If timeZone is undefined, toLocaleTimeString uses browser's timezone
			const timeString = date.toLocaleTimeString(locale, { 
				hour: 'numeric', 
				minute: '2-digit',
				hour12: true,
				timeZone: timeZone // Use Liferay timezone if available, otherwise browser timezone
			});

			if (diffDays === 0) {
				return 'Today at ' + timeString;
			} else if (diffDays === 1) {
				return 'Tomorrow at ' + timeString;
			} else if (diffDays === -1) {
				return 'Yesterday at ' + timeString;
			} else if (diffDays > 1 && diffDays < 7) {
				return 'In ' + diffDays + ' days at ' + timeString;
			} else if (diffDays < 0 && diffDays > -7) {
				return Math.abs(diffDays) + ' days ago at ' + timeString;
			} else {
				// For dates more than 7 days away, show full date and time using user's locale
				return date.toLocaleDateString(locale, { timeZone: timeZone }) + ' at ' + timeString;
			}
		} catch (e) {
			console.error('Error formatting due date:', e, dateString);
			return dateString;
		}
	}

	function escapeHtml(text) {
		const div = document.createElement('div');
		div.textContent = text;
		return div.innerHTML;
	}

	function showEmpty(container, message) {
		if (!container) return;
		container.innerHTML = '<div class="empty-state">' + escapeHtml(message) + '</div>';
	}

	function showError(container, message) {
		if (!container) return;
		container.innerHTML = '<div class="error-state">' + escapeHtml(message) + '</div>';
	}


	// Export for Liferay Fragment Editor compatibility
	if (typeof Liferay !== 'undefined') {
		Liferay.on('fragment:loaded', function() {
			init();
		});
	}

	// Expose selected helpers for testing when running in a JS test environment
	if (typeof window !== 'undefined') {
		window.WorkflowTaskTracker = Object.assign({}, window.WorkflowTaskTracker, {
			getAssetTypeLabel: getAssetTypeLabel,
			getUserRoleIds: getUserRoleIds,
			formatDate: formatDate,
			filterTasksByType: filterTasksByType
		});
	}
})();
