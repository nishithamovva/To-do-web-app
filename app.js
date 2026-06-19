// State Management
let lists = JSON.parse(localStorage.getItem('taskflow_lists')) || [
    { id: 'default', name: 'My Tasks' }
];

let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];
let currentListId = lists[0]?.id || 'default';
let editingTaskId = null;

// DOM Elements
const listsContainer = document.getElementById('lists-container');
const addListBtn = document.getElementById('add-list-btn');
const newListInputContainer = document.getElementById('new-list-input-container');
const newListInput = document.getElementById('new-list-input');
const saveListBtn = document.getElementById('save-list-btn');
const cancelListBtn = document.getElementById('cancel-list-btn');

const currentListTitle = document.getElementById('current-list-title');
const currentListDate = document.getElementById('current-list-date');
const newTaskInput = document.getElementById('new-task-input');
const newTaskDatetime = document.getElementById('new-task-datetime');
const addTaskBtn = document.getElementById('add-task-btn');

const incompleteTasksContainer = document.getElementById('incomplete-tasks');
const completedTasksContainer = document.getElementById('completed-tasks');

const editModal = document.getElementById('edit-modal');
const editTaskText = document.getElementById('edit-task-text');
const editTaskDatetime = document.getElementById('edit-task-datetime');
const closeModalBtn = document.getElementById('close-modal-btn');
const saveEditBtn = document.getElementById('save-edit-btn');

// Initialize App
function init() {
    updateDateDisplay();
    renderLists();
    renderTasks();
}

// Utility: Save to Local Storage
function saveState() {
    localStorage.setItem('taskflow_lists', JSON.stringify(lists));
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// Utility: Generate Unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Format Date string
function formatDatetime(datetimeStr) {
    if (!datetimeStr) return '';
    const date = new Date(datetimeStr);
    return new Intl.DateTimeFormat('en-US', { 
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' 
    }).format(date);
}

function updateDateDisplay() {
    const today = new Date();
    currentListDate.textContent = new Intl.DateTimeFormat('en-US', { 
        weekday: 'long', month: 'long', day: 'numeric' 
    }).format(today);
}

// --- List Management ---

function renderLists() {
    listsContainer.innerHTML = '';
    
    lists.forEach(list => {
        const li = document.createElement('li');
        li.className = `list-item ${list.id === currentListId ? 'active' : ''}`;
        li.dataset.id = list.id;
        
        li.innerHTML = `
            <i class="ph ph-list"></i>
            <span class="list-item-name">${list.name}</span>
            ${list.id !== 'default' ? `<button class="delete-list-btn" title="Delete list"><i class="ph ph-trash"></i></button>` : ''}
        `;
        
        li.addEventListener('click', (e) => {
            if (e.target.closest('.delete-list-btn')) {
                deleteList(list.id);
            } else {
                currentListId = list.id;
                renderLists();
                renderTasks();
            }
        });
        
        listsContainer.appendChild(li);
    });

    const activeList = lists.find(l => l.id === currentListId) || lists[0];
    if(activeList) currentListTitle.textContent = activeList.name;
}

function showNewListInput() {
    addListBtn.classList.add('hidden');
    newListInputContainer.classList.remove('hidden');
    newListInput.focus();
}

function hideNewListInput() {
    addListBtn.classList.remove('hidden');
    newListInputContainer.classList.add('hidden');
    newListInput.value = '';
}

function addNewList() {
    const name = newListInput.value.trim();
    if (name) {
        const newList = { id: generateId(), name };
        lists.push(newList);
        currentListId = newList.id;
        saveState();
        hideNewListInput();
        renderLists();
        renderTasks();
    }
}

function deleteList(id) {
    if (id === 'default') return; // Cannot delete default list
    if (confirm('Are you sure you want to delete this list and all its tasks?')) {
        lists = lists.filter(l => l.id !== id);
        tasks = tasks.filter(t => t.listId !== id);
        if (currentListId === id) {
            currentListId = 'default';
        }
        saveState();
        renderLists();
        renderTasks();
    }
}

// Event Listeners for Lists
addListBtn.addEventListener('click', showNewListInput);
cancelListBtn.addEventListener('click', hideNewListInput);
saveListBtn.addEventListener('click', addNewList);
newListInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addNewList();
});

// --- Task Management ---

function renderTasks() {
    incompleteTasksContainer.innerHTML = '';
    completedTasksContainer.innerHTML = '';
    
    const currentTasks = tasks.filter(t => t.listId === currentListId);
    
    let incompleteCount = 0;
    let completedCount = 0;

    currentTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;
        
        li.innerHTML = `
            <div class="checkbox">
                <i class="ph ph-check"></i>
            </div>
            <div class="task-content">
                <div class="task-title">${task.text}</div>
                ${task.datetime ? `
                <div class="task-meta">
                    <i class="ph ph-clock"></i> ${formatDatetime(task.datetime)}
                </div>` : ''}
            </div>
            <div class="task-actions">
                <button class="icon-btn edit-btn" title="Edit"><i class="ph ph-pencil-simple"></i></button>
                <button class="icon-btn delete-btn" title="Delete"><i class="ph ph-trash"></i></button>
            </div>
        `;
        
        // Checkbox click
        li.querySelector('.checkbox').addEventListener('click', () => toggleTaskComplete(task.id));
        
        // Actions
        li.querySelector('.edit-btn').addEventListener('click', () => openEditModal(task));
        li.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));

        if (task.completed) {
            completedTasksContainer.appendChild(li);
            completedCount++;
        } else {
            incompleteTasksContainer.appendChild(li);
            incompleteCount++;
        }
    });

    if (incompleteCount === 0) {
        incompleteTasksContainer.innerHTML = '<li style="color: var(--text-muted); padding: 1rem 0;">No pending tasks. You\'re all caught up!</li>';
    }
    
    document.querySelector('.task-list-wrapper.mt-4').style.display = completedCount > 0 ? 'block' : 'none';
}

function addTask() {
    const text = newTaskInput.value.trim();
    const datetime = newTaskDatetime.value;
    
    if (text) {
        const newTask = {
            id: generateId(),
            listId: currentListId,
            text,
            datetime,
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        tasks.push(newTask);
        saveState();
        
        newTaskInput.value = '';
        newTaskDatetime.value = '';
        
        renderTasks();
    }
}

function toggleTaskComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveState();
        renderTasks();
    }
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveState();
    renderTasks();
}

// Event Listeners for Tasks
addTaskBtn.addEventListener('click', addTask);
newTaskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// --- Edit Modal ---

function openEditModal(task) {
    editingTaskId = task.id;
    editTaskText.value = task.text;
    editTaskDatetime.value = task.datetime || '';
    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editingTaskId = null;
    editModal.classList.add('hidden');
}

function saveTaskEdit() {
    if (!editingTaskId) return;
    
    const text = editTaskText.value.trim();
    if (!text) return;

    const task = tasks.find(t => t.id === editingTaskId);
    if (task) {
        task.text = text;
        task.datetime = editTaskDatetime.value;
        saveState();
        renderTasks();
        closeEditModal();
    }
}

closeModalBtn.addEventListener('click', closeEditModal);
saveEditBtn.addEventListener('click', saveTaskEdit);
editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
});

// Boot
init();
