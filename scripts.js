
let tasks = []; 
let currentFilter = 'all';
let currentSearch = ''; 
let pendingDeleteIndex = null; 
let deleteTimeoutId = null; 
let dialogTimerInterval = null;

function formatTime(seconds) {
const mins = Math.floor(seconds / 60);
const secs = seconds % 60;
return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

function handleAddTask() {
const input = document.getElementById('taskInput');
const btn = document.getElementById('addBtn');
const text = input.value.trim();

if (!text) {
showNotification('Please enter a task!', 'error');
return;
}

btn.disabled = true;
btn.classList.add('loading');

setTimeout(() => {
addTask(text);
input.value = '';

btn.disabled = false;
btn.classList.remove('loading');

showNotification('Task added!', 'success');
}, 1000);
}

function addTask(text) {
const task = {
text,
completed: false,
expired: false,
timeLeft: 60,
intervalId: null, 
paused: false 
};

tasks.push(task);

saveToLocalStorage();

renderTasks();

const newIndex = tasks.length - 1;
startTaskTimer(newIndex);
}


function startTaskTimer(taskIndex) {
const task = tasks[taskIndex];

if (task.intervalId) {
clearInterval(task.intervalId);
}

if (task.completed || task.expired || task.timeLeft <= 0) return;

task.intervalId = setInterval(() => {
task.timeLeft--;

updateTimerDisplay(taskIndex);
saveToLocalStorage();

if (task.timeLeft <= 0) {
  clearInterval(task.intervalId);
  task.intervalId = null;
  markTaskExpired(taskIndex);
}
}, 1000);
}

function updateTimerDisplay(taskIndex) {
const timerEl = document.querySelector('[data-timer="' + taskIndex + '"]');
if (!timerEl) return;

const task = tasks[taskIndex];
timerEl.textContent = formatTime(task.timeLeft);

timerEl.className = 'task-timer';
if (task.timeLeft <= 10) {
timerEl.classList.add('danger');
} else if (task.timeLeft <= 20) {
timerEl.classList.add('warn');
}
}

function markTaskExpired(taskIndex) {
const task = tasks[taskIndex];
task.expired = true;

const timerEl = document.querySelector('[data-timer="' + taskIndex + '"]');
if (timerEl) {
timerEl.textContent = 'EXPIRED';
timerEl.className = 'task-timer expired-label';
}

const taskEl = document.querySelector('[data-index="' + taskIndex + '"]');
if (taskEl) {
taskEl.classList.add('expired');
}

showNotification('"' + task.text + '" expired!', 'warning');
saveToLocalStorage();
}

function togglePauseTimer(taskIndex) {
const task = tasks[taskIndex];
const pauseBtn = document.querySelector('[data-pause="' + taskIndex + '"]');

if (task.paused) {
// Resume
task.paused = false;
if (pauseBtn) pauseBtn.textContent = 'Pause';
startTaskTimer(taskIndex);
} else {
// Pause
task.paused = true;
if (task.intervalId) {
clearInterval(task.intervalId);
task.intervalId = null;
}
if (pauseBtn) pauseBtn.textContent = 'Resume';
}

saveToLocalStorage();
}

function debounce(func, delay) {
let timeoutId;

return function (...args) {
document.getElementById('searchStatus').textContent = 'Searching...';

clearTimeout(timeoutId); 

timeoutId = setTimeout(() => {
  func.apply(this, args);
  document.getElementById('searchStatus').textContent = '';
}, delay);
};
}


function filterTasks(query) {
currentSearch = query.toLowerCase();
renderTasks();
}


document.getElementById('search').addEventListener(
'input',
debounce((e) => {
filterTasks(e.target.value);
}, 300)
);

function showNotification(message, type = 'success') {
const container = document.getElementById('notifications');

const notification = document.createElement('div');
notification.className = 'notification ' + type;
notification.textContent = message;

container.appendChild(notification);

setTimeout(() => {
notification.classList.add('fade-out');

setTimeout(() => {
  notification.remove();
}, 300);
}, 3000);
}

function refreshTasks() {
const btn = document.getElementById('refreshBtn');
btn.disabled = true;
showLoadingOverlay();

setTimeout(() => {

tasks.forEach(task => {
if (task.intervalId) clearInterval(task.intervalId);
});

tasks = generateRandomTasks();
saveToLocalStorage();

hideLoadingOverlay();
renderTasks();

tasks.forEach((task, index) => {
  startTaskTimer(index);
});

btn.disabled = false;
showNotification('Tasks refreshed!', 'success');
}, 2000);
}

function showLoadingOverlay() {
document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoadingOverlay() {
document.getElementById('loadingOverlay').classList.add('hidden');
}

function generateRandomTasks() {
const samples = [
'Review lecture slides',
'Submit assignment',
'Read chapter 5',
'Practice coding exercises',
'Attend group meeting',
'Update project repo',
'Write reflection answers',
'Watch tutorial video',
];

const shuffled = samples.sort(() => Math.random() - 0.5);
return shuffled.slice(0, 4).map(text => ({
text,
completed: false,
expired: false,
timeLeft: 60,
intervalId: null,
paused: false,
}));
}

function confirmDelete(taskIndex) {
pendingDeleteIndex = taskIndex;

document.getElementById('confirmDialog').classList.remove('hidden');

let secondsLeft = 5;
document.getElementById('dialogTimer').textContent = secondsLeft;

dialogTimerInterval = setInterval(() => {
secondsLeft--;
document.getElementById('dialogTimer').textContent = secondsLeft;
}, 1000);

deleteTimeoutId = setTimeout(() => {
clearInterval(dialogTimerInterval);
hideConfirmDialog();
showNotification('Delete cancelled (timeout)', 'warning');
pendingDeleteIndex = null;
}, 5000);
}

function hideConfirmDialog() {
document.getElementById('confirmDialog').classList.add('hidden');
clearTimeout(deleteTimeoutId);
clearInterval(dialogTimerInterval);
}

document.getElementById('confirmYes').addEventListener('click', () => {
if (pendingDeleteIndex === null) return;

clearTimeout(deleteTimeoutId);
clearInterval(dialogTimerInterval);
hideConfirmDialog();

deleteTask(pendingDeleteIndex);
showNotification('Task deleted', 'success');
pendingDeleteIndex = null;
});

document.getElementById('confirmNo').addEventListener('click', () => {
hideConfirmDialog();
showNotification('Delete cancelled', 'warning');
pendingDeleteIndex = null;
});

function deleteTask(taskIndex) {
const task = tasks[taskIndex];

if (task.intervalId) {
clearInterval(task.intervalId);
}

tasks.splice(taskIndex, 1);
saveToLocalStorage();
renderTasks();

tasks.forEach((t, i) => {
if (!t.completed && !t.expired && !t.paused && t.timeLeft > 0) {
if (t.intervalId) clearInterval(t.intervalId);
startTaskTimer(i);
}
});
}

function toggleComplete(taskIndex) {
const task = tasks[taskIndex];
task.completed = !task.completed;

if (task.completed && task.intervalId) {
clearInterval(task.intervalId);
task.intervalId = null;
} else if (!task.completed && !task.expired && task.timeLeft > 0) {

startTaskTimer(taskIndex);
}

saveToLocalStorage();
renderTasks();
}

function setFilter(filter, btn) {
currentFilter = filter;

document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');

renderTasks();
}


function renderTasks() {
const list = document.getElementById('taskList');
list.innerHTML = '';


const visibleTasks = tasks
.map((task, index) => ({ task, index }))
.filter(({ task }) => {
if (currentFilter === 'active' && (task.completed || task.expired)) return false;
if (currentFilter === 'completed' && !task.completed) return false;
if (currentFilter === 'expired' && !task.expired) return false;

  if (currentSearch && !task.text.toLowerCase().includes(currentSearch)) return false;

  return true;
});
if (visibleTasks.length === 0) {
document.getElementById('emptyMsg').classList.remove('hidden');
} else {
document.getElementById('emptyMsg').classList.add('hidden');
}

visibleTasks.forEach(({ task, index }) => {
const li = document.createElement('li');
li.className = 'task-item' +
(task.completed ? ' completed' : '') +
(task.expired ? ' expired' : '');
li.setAttribute('data-index', index);

const checkbox = document.createElement('input');
checkbox.type = 'checkbox';
checkbox.checked = task.completed;
checkbox.onchange = () => toggleComplete(index);

const span = document.createElement('span');
span.className = 'task-text';
span.textContent = task.text;

const timer = document.createElement('span');
timer.className = 'task-timer';
timer.setAttribute('data-timer', index);

if (task.expired) {
  timer.textContent = 'EXPIRED';
  timer.classList.add('expired-label');
} else {
  timer.textContent = formatTime(task.timeLeft);
  if (task.timeLeft <= 10) timer.classList.add('danger');
  else if (task.timeLeft <= 20) timer.classList.add('warn');
}

const pauseBtn = document.createElement('button');
pauseBtn.className = 'pause-btn';
pauseBtn.textContent = task.paused ? 'Resume' : 'Pause';
pauseBtn.setAttribute('data-pause', index);
pauseBtn.disabled = task.completed || task.expired;
pauseBtn.onclick = () => togglePauseTimer(index);

const delBtn = document.createElement('button');
delBtn.className = 'delete-btn';
delBtn.textContent = '✕';
delBtn.onclick = () => confirmDelete(index);

li.append(checkbox, span, timer, pauseBtn, delBtn);
list.appendChild(li);
});
}

function saveToLocalStorage() {
const toSave = tasks.map(task => ({
text: task.text,
completed: task.completed,
expired: task.expired,
timeLeft: task.timeLeft,
paused: task.paused,
}));
localStorage.setItem('pf102_tasks', JSON.stringify(toSave));
}

function loadFromLocalStorage() {
const saved = localStorage.getItem('pf102_tasks');
if (!saved) return;

const parsed = JSON.parse(saved);
tasks = parsed.map(t => ({
...t,
intervalId: null,
}));

renderTasks();

tasks.forEach((task, index) => {
if (!task.completed && !task.expired && !task.paused && task.timeLeft > 0) {
startTaskTimer(index);
}
});
}

document.getElementById('taskInput').addEventListener('keydown', (e) => {
if (e.key === 'Enter') handleAddTask();
});

loadFromLocalStorage();

if (tasks.length === 0) {
tasks = generateRandomTasks();
saveToLocalStorage();
renderTasks();
tasks.forEach((task, index) => startTaskTimer(index));
}