// --- State ---
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
let timerIntervals = {}; // taskId -> intervalId

// --- DOM refs ---
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const summaryBar = document.getElementById('summaryBar');
const taskCount = document.getElementById('taskCount');
const totalTime = document.getElementById('totalTime');

// --- Helpers ---
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

// --- Computed elapsed time for a task ---
function getElapsed(task) {
  let elapsed = task.loggedMs;
  if (task.timerState === 'running' && task.timerStartedAt) {
    elapsed += Date.now() - task.timerStartedAt;
  }
  return elapsed;
}

// --- Render ---
function render() {
  taskList.innerHTML = '';

  const hasTasks = tasks.length > 0;
  emptyState.style.display = hasTasks ? 'none' : '';
  summaryBar.style.display = hasTasks ? '' : 'none';

  if (hasTasks) {
    const completedCount = tasks.filter((t) => t.completed).length;
    taskCount.textContent = `${completedCount} of ${tasks.length} completed`;

    let totalMs = 0;
    tasks.forEach((t) => (totalMs += getElapsed(t)));
    totalTime.textContent = `Total: ${formatTime(totalMs)}`;
  }

  tasks.forEach((task) => {
    const el = document.createElement('div');
    el.className = 'task-item' + (task.completed ? ' completed' : '');
    el.dataset.id = task.id;

    const elapsed = getElapsed(task);
    const isRunning = task.timerState === 'running';
    const isPaused = task.timerState === 'paused';

    el.innerHTML = `
      <div class="task-row">
        <div class="checkbox" data-action="toggle">
          <svg viewBox="0 0 12 12"><polyline points="2 6 5 9 10 3"/></svg>
        </div>
        <span class="task-name">${escapeHtml(task.name)}</span>
        <button class="delete-btn" data-action="delete" title="Delete task">
          <svg viewBox="0 0 14 14"><line x1="3" y1="3" x2="11" y2="11"/><line x1="11" y1="3" x2="3" y2="11"/></svg>
        </button>
      </div>
      <div class="time-row">
        <span class="time-display${isRunning ? ' running' : ''}${isPaused ? ' paused' : ''}">${formatTime(elapsed)}</span>
        ${
          task.completed
            ? ''
            : `
          ${
            isRunning
              ? `
            <button class="timer-btn btn-pause" data-action="pause" title="Pause">
              <svg viewBox="0 0 14 14"><rect x="3" y="2" width="3" height="10" rx="0.5"/><rect x="8" y="2" width="3" height="10" rx="0.5"/></svg>
            </button>
            <button class="timer-btn btn-stop" data-action="stop" title="Stop">
              <svg viewBox="0 0 14 14"><rect x="3" y="3" width="8" height="8" rx="1"/></svg>
            </button>
          `
              : `
            <button class="timer-btn btn-start" data-action="start" title="${isPaused ? 'Resume' : 'Start'}">
              <svg viewBox="0 0 14 14"><polygon points="4,2 12,7 4,12"/></svg>
            </button>
            ${
              isPaused
                ? `
              <button class="timer-btn btn-stop" data-action="stop" title="Stop">
                <svg viewBox="0 0 14 14"><rect x="3" y="3" width="8" height="8" rx="1"/></svg>
              </button>
            `
                : ''
            }
          `
          }
        `
        }
      </div>
    `;

    taskList.appendChild(el);
  });

  // Restart live-update intervals for running timers
  Object.values(timerIntervals).forEach(clearInterval);
  timerIntervals = {};
  tasks.forEach((task) => {
    if (task.timerState === 'running') {
      timerIntervals[task.id] = setInterval(() => {
        const el = document.querySelector(`.task-item[data-id="${task.id}"]`);
        if (el) {
          const timeEl = el.querySelector('.time-display');
          if (timeEl) timeEl.textContent = formatTime(getElapsed(task));
        }
        // Update total time in summary
        let totalMs = 0;
        tasks.forEach((t) => (totalMs += getElapsed(t)));
        totalTime.textContent = `Total: ${formatTime(totalMs)}`;
      }, 1000);
    }
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Actions ---
function addTask(name) {
  name = name.trim();
  if (!name) return;
  tasks.push({
    id: generateId(),
    name,
    completed: false,
    loggedMs: 0,
    timerState: 'stopped', // 'stopped' | 'running' | 'paused'
    timerStartedAt: null,
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  // Stop timer if completing
  if (task.completed && task.timerState !== 'stopped') {
    if (task.timerState === 'running' && task.timerStartedAt) {
      task.loggedMs += Date.now() - task.timerStartedAt;
    }
    task.timerState = 'stopped';
    task.timerStartedAt = null;
  }
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function startTimer(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task || task.completed) return;
  task.timerState = 'running';
  task.timerStartedAt = Date.now();
  saveTasks();
  render();
}

function pauseTimer(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task || task.timerState !== 'running') return;
  if (task.timerStartedAt) {
    task.loggedMs += Date.now() - task.timerStartedAt;
  }
  task.timerState = 'paused';
  task.timerStartedAt = null;
  saveTasks();
  render();
}

function stopTimer(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  if (task.timerState === 'running' && task.timerStartedAt) {
    task.loggedMs += Date.now() - task.timerStartedAt;
  }
  task.timerState = 'stopped';
  task.timerStartedAt = null;
  saveTasks();
  render();
}

// --- Event listeners ---
addBtn.addEventListener('click', () => {
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    addTask(taskInput.value);
    taskInput.value = '';
  }
});

taskList.addEventListener('click', (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const taskItem = actionEl.closest('.task-item');
  if (!taskItem) return;
  const id = taskItem.dataset.id;
  const action = actionEl.dataset.action;

  switch (action) {
    case 'toggle':
      toggleTask(id);
      break;
    case 'delete':
      deleteTask(id);
      break;
    case 'start':
      startTimer(id);
      break;
    case 'pause':
      pauseTimer(id);
      break;
    case 'stop':
      stopTimer(id);
      break;
  }
});

// --- Init ---
render();
