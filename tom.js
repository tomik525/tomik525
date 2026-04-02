
// === 1. ХРАНИЛИЩЕ (LocalStorage + API) ===
const Storage = {
  loadTasks() {
    const saved = localStorage.getItem('tasks');
    return saved ? JSON.parse(saved) : [];
  },
  saveTasks(tasks) {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  },
  async loadApiTasks() {
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/todos');
      const data = await res.json();
      return data.slice(0, 5).map(task => ({
        id: `api-${task.id}`,
        text: task.title,
        completed: task.completed,
        priority: 'medium',
        category: 'work',
        createdAt: new Date().toISOString()
      }));
    } catch (err) {
      console.error('Ошибка загрузки API:', err);
      return [];
    }
  }
};

// === 2. ЛОГИКА (TaskManager) ===
class TaskManager {
  constructor() {
    this.tasks = [...Storage.loadTasks()];
    this.apiTasks = [];
  }

  addTask(text, priority, category) {
    const task = {
      id: Date.now().toString(),
      text: text.trim(),
      completed: false,
      priority,
      category,
      createdAt: new Date().toISOString()
    };
    this.tasks.push(task);
    this.save();
    return task;
  }

  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) task.completed = !task.completed;
    this.save();
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
  }

  editTask(id, newText) {
    const task = this.tasks.find(t => t.id === id);
    if (task) task.text = newText.trim();
    this.save();
  }

  filterTasks(filter) {
    if (filter === 'all') return this.tasks;
    if (filter === 'completed') return this.tasks.filter(t => t.completed);
    if (filter === 'pending') return this.tasks.filter(t => !t.completed);
    if (['work', 'study', 'personal'].includes(filter)) {
      return this.tasks.filter(t => t.category === filter);
    }
    return this.tasks;
  }

  searchTasks(query) {
    if (!query) return this.tasks;
    return this.tasks.filter(t => t.text.toLowerCase().includes(query.toLowerCase()));
  }

  save() {
    Storage.saveTasks(this.tasks);
  }

  async loadApi() {
    this.apiTasks = await Storage.loadApiTasks();
  }
}

// === 3. UI (Интерфейс) ===
class UI {
  constructor() {
    this.taskManager = new TaskManager();
    this.init();
  }

  init() {
    this.bindEvents();
    this.render();
    this.loadApi();
    this.loadTheme();
  }

  bindEvents() {
    // Добавление задачи
    document.getElementById('taskForm').addEventListener('submit', e => {
      e.preventDefault();
      const text = document.getElementById('taskText').value;
      const priority = document.getElementById('priority').value;
      const category = document.getElementById('category').value;
      this.taskManager.addTask(text, priority, category);
      this.render();
      document.getElementById('taskText').value = '';
    });

    // Поиск
    document.getElementById('searchInput').addEventListener('input', () => this.render());

    // Фильтры
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.render();
      });
    });

    // Темная тема
    document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

    // Клик по задаче (переключение/удаление/редактирование)
    document.addEventListener('click', e => {
      const taskItem = e.target.closest('.task-item');
      if (!taskItem) return;

      const id = taskItem.dataset.id;

      if (e.target.classList.contains('delete-btn')) {
        this.taskManager.deleteTask(id);
        this.render();
      } else if (e.target.classList.contains('edit-btn')) {
        const newText = prompt('Редактировать задачу:', taskItem.querySelector('span').textContent);
        if (newText !== null) this.taskManager.editTask(id, newText);
        this.render();
      } else if (e.target.tagName === 'SPAN') {
        this.taskManager.toggleTask(id);
        this.render();
      }
    });
  }

  render() {
    const filterBtn = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    const query = document.getElementById('searchInput').value;

    let filteredTasks = this.taskManager.filterTasks(filterBtn);
    if (query) filteredTasks = this.taskManager.searchTasks(query);

    const taskList = document.getElementById('taskList');
    taskList.innerHTML = '';

    const priorityIcon = { high: '🔺', medium: '🟡', low: '🔽' };

    filteredTasks.forEach(task => {
      const li = document.createElement('li');
      li.className = `task-item ${task.priority} ${task.completed ? 'completed' : ''}`;
      li.dataset.id = task.id;
      li.innerHTML = `
        <span>${priorityIcon[task.priority]} ${task.text}</span>
        <div class="task-actions">
          <button class="edit-btn">✏️</button>
          <button class="delete-btn">🗑️</button>
        </div>
      `;
      taskList.appendChild(li);
    });

    this.renderApiTasks();
  }

  renderApiTasks() {
    const apiList = document.getElementById('apiTaskList');
    apiList.innerHTML = '';

    const priorityIcon = { high: '🔺', medium: '🟡', low: '🔽' };

    this.taskManager.apiTasks.forEach(task => {
      const li = document.createElement('li');
      li.className = 'api-task-item';
      li.innerHTML = `
        <span>${priorityIcon[task.priority]} ${task.text} ${task.completed ? '✅' : ''}</span>
      `;
      apiList.appendChild(li);
    });
  }

  toggleTheme() {
    const body = document.body;
    const isDark = body.getAttribute('data-theme') === 'dark';
    body.setAttribute('data-theme', isDark ? 'light' : 'dark');
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
    document.getElementById('themeToggle').textContent = isDark ? '🌙 Темная тема' : '☀️ Светлая тема';
  }

  loadTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      document.body.setAttribute('data-theme', 'dark');
      document.getElementById('themeToggle').textContent = '☀️ Светлая тема';
    }
  }

  async loadApi() {
    await this.taskManager.loadApi();
    this.render();
  }
}

// === 4. ИНИЦИАЛИЗАЦИЯ ===
new UI();
