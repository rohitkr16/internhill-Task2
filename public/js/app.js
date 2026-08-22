/* ═══════════════════════════════════════════════════════════════════
   TaskFlow — Frontend Application Logic
   Handles API calls, state management, DOM rendering, and interactions
   ═══════════════════════════════════════════════════════════════════ */

const API_BASE = '/api/tasks';

// ─── State ──────────────────────────────────────────────────────────
const state = {
  tasks: [],
  filter: 'all',
  priority: '',
  search: '',
  editingId: null,
  deletingId: null,
};

// ─── DOM References ─────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const els = {
  taskList: $('#task-list'),
  emptyState: $('#empty-state'),
  modalOverlay: $('#modal-overlay'),
  deleteOverlay: $('#delete-overlay'),
  taskForm: $('#task-form'),
  modalTitle: $('#modal-title'),
  btnSubmitText: $('#btn-submit-text'),
  searchInput: $('#search-input'),
  filterPriority: $('#filter-priority'),
  toastContainer: $('#toast-container'),
  // Form fields
  taskId: $('#task-id'),
  taskTitle: $('#task-title'),
  taskDescription: $('#task-description'),
  taskPriority: $('#task-priority'),
  taskStatus: $('#task-status'),
  taskDueDate: $('#task-due-date'),
  // Stats
  statTotal: $('#stat-total'),
  statPending: $('#stat-pending'),
  statProgress: $('#stat-progress'),
  statCompleted: $('#stat-completed'),
};

// ─── API Helpers ────────────────────────────────────────────────────
async function api(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'API request failed');
    return data;
  } catch (err) {
    console.error('API Error:', err);
    throw err;
  }
}

async function fetchTasks() {
  const params = new URLSearchParams();
  if (state.filter !== 'all') params.set('status', state.filter);
  if (state.priority) params.set('priority', state.priority);
  if (state.search) params.set('search', state.search);
  const query = params.toString();
  const { data } = await api(`${query ? '?' + query : ''}`);
  return data;
}

async function fetchStats() {
  const { data } = await api('/stats');
  return data;
}

async function createTask(taskData) {
  const { data } = await api('', {
    method: 'POST',
    body: JSON.stringify(taskData),
  });
  return data;
}

async function updateTask(id, taskData) {
  const { data } = await api(`/${id}`, {
    method: 'PUT',
    body: JSON.stringify(taskData),
  });
  return data;
}

async function completeTask(id) {
  const { data } = await api(`/${id}/complete`, { method: 'PATCH' });
  return data;
}

async function deleteTask(id) {
  await api(`/${id}`, { method: 'DELETE' });
}

// ─── Rendering ──────────────────────────────────────────────────────
function renderTasks(tasks) {
  state.tasks = tasks;

  if (tasks.length === 0) {
    els.taskList.innerHTML = '';
    els.emptyState.style.display = 'flex';
    return;
  }

  els.emptyState.style.display = 'none';

  els.taskList.innerHTML = tasks.map((task, i) => {
    const isCompleted = task.status === 'completed';
    const dueInfo = getDueInfo(task.due_date);

    return `
      <article class="task-card ${isCompleted ? 'completed' : ''}"
               data-id="${task.id}" data-priority="${task.priority}"
               style="animation-delay: ${i * 0.05}s">
        <div class="task-card-top">
          <label class="task-checkbox">
            <input type="checkbox" ${isCompleted ? 'checked' : ''}
                   onchange="handleToggleComplete(${task.id}, this.checked)" />
            <span class="checkmark">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </span>
          </label>
          <div class="task-content">
            <h3 class="task-title">${escapeHtml(task.title)}</h3>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
              <span class="task-badge badge-priority-${task.priority}">${task.priority}</span>
              <span class="task-badge badge-status-${task.status}">${formatStatus(task.status)}</span>
              ${dueInfo ? `
                <span class="task-due ${dueInfo.overdue ? 'overdue' : ''}">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  ${dueInfo.label}
                </span>
              ` : ''}
            </div>
          </div>
          <div class="task-actions">
            <button class="btn-icon btn-icon-edit" onclick="handleEdit(${task.id})" aria-label="Edit task" title="Edit">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon btn-icon-delete" onclick="handleDeletePrompt(${task.id})" aria-label="Delete task" title="Delete">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderStats(stats) {
  animateNumber(els.statTotal, stats.total || 0);
  animateNumber(els.statPending, stats.pending || 0);
  animateNumber(els.statProgress, stats.in_progress || 0);
  animateNumber(els.statCompleted, stats.completed || 0);
}

function animateNumber(el, target) {
  const current = parseInt(el.textContent) || 0;
  if (current === target) return;

  const duration = 400;
  const start = performance.now();

  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = Math.round(current + (target - current) * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ─── Helpers ────────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatStatus(status) {
  return status.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getDueInfo(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

  let label;
  if (diffDays < 0) label = `${Math.abs(diffDays)}d overdue`;
  else if (diffDays === 0) label = 'Due today';
  else if (diffDays === 1) label = 'Due tomorrow';
  else if (diffDays <= 7) label = `Due in ${diffDays} days`;
  else label = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return { label, overdue: diffDays < 0 };
}

// ─── Modal ──────────────────────────────────────────────────────────
function openModal(editTask = null) {
  state.editingId = editTask ? editTask.id : null;
  els.modalTitle.textContent = editTask ? 'Edit Task' : 'New Task';
  els.btnSubmitText.textContent = editTask ? 'Save Changes' : 'Create Task';

  // Fill form
  els.taskId.value = editTask ? editTask.id : '';
  els.taskTitle.value = editTask ? editTask.title : '';
  els.taskDescription.value = editTask ? editTask.description : '';
  els.taskPriority.value = editTask ? editTask.priority : 'medium';
  els.taskStatus.value = editTask ? editTask.status : 'pending';
  els.taskDueDate.value = editTask ? (editTask.due_date || '') : '';

  els.modalOverlay.classList.add('active');
  setTimeout(() => els.taskTitle.focus(), 200);
}

function closeModal() {
  els.modalOverlay.classList.remove('active');
  els.taskForm.reset();
  state.editingId = null;
}

function openDeleteModal(id) {
  state.deletingId = id;
  els.deleteOverlay.classList.add('active');
}

function closeDeleteModal() {
  els.deleteOverlay.classList.remove('active');
  state.deletingId = null;
}

// ─── Toast Notifications ────────────────────────────────────────────
function showToast(message, type = 'success') {
  const icons = {
    success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span>${escapeHtml(message)}</span>
  `;

  els.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ─── Event Handlers ─────────────────────────────────────────────────
async function handleSubmit(e) {
  e.preventDefault();

  const taskData = {
    title: els.taskTitle.value.trim(),
    description: els.taskDescription.value.trim(),
    priority: els.taskPriority.value,
    status: els.taskStatus.value,
    due_date: els.taskDueDate.value || null,
  };

  if (!taskData.title) {
    showToast('Please enter a task title', 'error');
    els.taskTitle.focus();
    return;
  }

  try {
    if (state.editingId) {
      await updateTask(state.editingId, taskData);
      showToast('Task updated successfully');
    } else {
      await createTask(taskData);
      showToast('Task created successfully');
    }
    closeModal();
    await refreshData();
  } catch (err) {
    showToast(err.message || 'Something went wrong', 'error');
  }
}

async function handleToggleComplete(id, checked) {
  try {
    if (checked) {
      await completeTask(id);
      showToast('Task completed! 🎉');
    } else {
      await updateTask(id, { status: 'pending' });
      showToast('Task reopened');
    }
    await refreshData();
  } catch (err) {
    showToast(err.message || 'Failed to update task', 'error');
    await refreshData(); // revert checkbox
  }
}

function handleEdit(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) openModal(task);
}

function handleDeletePrompt(id) {
  openDeleteModal(id);
}

async function handleConfirmDelete() {
  if (!state.deletingId) return;

  try {
    const card = document.querySelector(`.task-card[data-id="${state.deletingId}"]`);
    if (card) {
      card.classList.add('removing');
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    await deleteTask(state.deletingId);
    closeDeleteModal();
    showToast('Task deleted');
    await refreshData();
  } catch (err) {
    showToast(err.message || 'Failed to delete task', 'error');
    closeDeleteModal();
  }
}

function handleFilterClick(filter) {
  state.filter = filter;
  $$('.chip').forEach(c => c.classList.remove('chip-active'));
  $(`[data-filter="${filter}"]`).classList.add('chip-active');
  refreshData();
}

let searchTimeout;
function handleSearch(e) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    state.search = e.target.value.trim();
    refreshData();
  }, 300);
}

function handlePriorityFilter(e) {
  state.priority = e.target.value;
  refreshData();
}

// ─── Refresh ────────────────────────────────────────────────────────
async function refreshData() {
  try {
    const [tasks, stats] = await Promise.all([fetchTasks(), fetchStats()]);
    renderTasks(tasks);
    renderStats(stats);
  } catch (err) {
    showToast('Failed to load tasks', 'error');
  }
}

// ─── Event Bindings ─────────────────────────────────────────────────
function init() {
  // Add task buttons
  $('#btn-add-task').addEventListener('click', () => openModal());
  $('#btn-empty-add').addEventListener('click', () => openModal());

  // Modal
  $('#modal-close').addEventListener('click', closeModal);
  $('#btn-cancel').addEventListener('click', closeModal);
  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay) closeModal();
  });

  // Form submit
  els.taskForm.addEventListener('submit', handleSubmit);

  // Delete modal
  $('#btn-cancel-delete').addEventListener('click', closeDeleteModal);
  $('#btn-confirm-delete').addEventListener('click', handleConfirmDelete);
  els.deleteOverlay.addEventListener('click', (e) => {
    if (e.target === els.deleteOverlay) closeDeleteModal();
  });

  // Filters
  $$('.chip').forEach(chip => {
    chip.addEventListener('click', () => handleFilterClick(chip.dataset.filter));
  });

  // Search
  els.searchInput.addEventListener('input', handleSearch);

  // Priority filter
  els.filterPriority.addEventListener('change', handlePriorityFilter);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (els.deleteOverlay.classList.contains('active')) closeDeleteModal();
      else if (els.modalOverlay.classList.contains('active')) closeModal();
    }
    if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      openModal();
    }
  });

  // Initial load
  refreshData();
}

// Make handlers available globally for inline onclick
window.handleToggleComplete = handleToggleComplete;
window.handleEdit = handleEdit;
window.handleDeletePrompt = handleDeletePrompt;

// Boot
document.addEventListener('DOMContentLoaded', init);
