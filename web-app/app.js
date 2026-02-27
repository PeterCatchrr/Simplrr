(function() {
  'use strict';

  const KEYS = {
    projects: '@simplrr_projects',
    tasks: '@simplrr_tasks',
    subtasks: '@simplrr_subtasks',
    settings: '@simplrr_settings',
    listGroups: '@simplrr_listGroups',
    tags: '@simplrr_tags',
    profile: '@simplrr_profile',
    theme: '@simplrr_web_theme',
    focusMode: '@simplrr_web_focus_mode',
    priorityDate: '@simplrr_web_priority_date',
  };

  let _id = 0;
  function genId() {
    _id++;
    return Date.now() + '-' + _id + '-' + Math.random().toString(36).slice(2, 9);
  }

  function getAll(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function setAll(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function getObj(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function setObj(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // State
  let state = {
    view: 'today',
    viewId: null,
    selectedTaskId: null,
    focusMode: false,
    searchQuery: '',
    sidebarOpen: false,
  };

  // Data helpers
  function getAllTasks() {
    return getAll(KEYS.tasks).sort((a, b) => b.createdAt - a.createdAt);
  }

  function getFocusTasks() {
    return getAll(KEYS.tasks).filter(t => t.isFocus && !t.completedAt);
  }

  function getTodayTasks() {
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const eod = endOfDay.getTime();
    return getAll(KEYS.tasks)
      .filter(t => !t.completedAt && t.dueDate && t.dueDate <= eod)
      .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
  }

  function getInboxTasks() {
    return getAll(KEYS.tasks)
      .filter(t => !t.projectId && !t.completedAt)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  function getUpcomingTasks() {
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    const eod = endOfDay.getTime();
    return getAll(KEYS.tasks)
      .filter(t => !t.completedAt && t.dueDate && t.dueDate > eod)
      .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));
  }

  function getSomedayTasks() {
    return getAll(KEYS.tasks)
      .filter(t => !t.completedAt && !t.dueDate && !t.projectId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  function getCompletedTasks() {
    return getAll(KEYS.tasks)
      .filter(t => !!t.completedAt)
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  }

  function getProjectTasks(projectId) {
    return getAll(KEYS.tasks)
      .filter(t => t.projectId === projectId && !t.completedAt)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  function getAllProjects() {
    return getAll(KEYS.projects).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  function getListGroups() {
    return getAll(KEYS.listGroups).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  function getProject(id) {
    return getAll(KEYS.projects).find(p => p.id === id) || null;
  }

  function getAllTagsMap() {
    const tags = getAll(KEYS.tags);
    const map = {};
    tags.forEach(t => { map[t.id] = t; });
    return map;
  }

  function getStaleTasks() {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
    return getAll(KEYS.tasks).filter(t => {
      if (t.completedAt) return false;
      const lastActive = t.lastInteractedAt || t.createdAt;
      if (lastActive > sevenDaysAgo) return false;
      if (t.declutterDismissedAt && t.declutterDismissedAt > threeDaysAgo) return false;
      return true;
    });
  }

  function createTask(title, projectId, dueDate) {
    const tasks = getAll(KEYS.tasks);
    const task = {
      id: genId(), title, createdAt: Date.now(),
      dueDate: dueDate || null, completedAt: null,
      isFocus: false, isImportant: false,
      projectId: projectId || null,
      tags: [], notes: '',
      lastInteractedAt: Date.now(),
    };
    tasks.push(task);
    setAll(KEYS.tasks, tasks);
    return task;
  }

  function updateTask(id, updates) {
    const tasks = getAll(KEYS.tasks);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    tasks[idx] = { ...tasks[idx], ...updates, lastInteractedAt: Date.now() };
    setAll(KEYS.tasks, tasks);
  }

  function deleteTask(id) {
    let tasks = getAll(KEYS.tasks);
    tasks = tasks.filter(t => t.id !== id);
    setAll(KEYS.tasks, tasks);
    let subtasks = getAll(KEYS.subtasks);
    subtasks = subtasks.filter(s => s.taskId !== id);
    setAll(KEYS.subtasks, subtasks);
  }

  function completeTask(id) {
    const tasks = getAll(KEYS.tasks);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    tasks[idx] = { ...tasks[idx], completedAt: Date.now(), isFocus: false, lastInteractedAt: Date.now() };
    setAll(KEYS.tasks, tasks);
  }

  function uncompleteTask(id) {
    const tasks = getAll(KEYS.tasks);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    tasks[idx] = { ...tasks[idx], completedAt: null, lastInteractedAt: Date.now() };
    setAll(KEYS.tasks, tasks);
  }

  function toggleFocus(id) {
    const tasks = getAll(KEYS.tasks);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return false;
    const task = tasks[idx];
    if (!task.isFocus) {
      const focusCount = tasks.filter(t => t.isFocus && !t.completedAt).length;
      if (focusCount >= 3) return false;
    }
    tasks[idx] = { ...tasks[idx], isFocus: !task.isFocus, lastInteractedAt: Date.now() };
    setAll(KEYS.tasks, tasks);
    return true;
  }

  function getSubtasks(taskId) {
    return getAll(KEYS.subtasks).filter(s => s.taskId === taskId);
  }

  function createSubtask(title, taskId) {
    const subtasks = getAll(KEYS.subtasks);
    const sub = { id: genId(), title, isDone: false, taskId };
    subtasks.push(sub);
    setAll(KEYS.subtasks, subtasks);
    return sub;
  }

  function toggleSubtask(id) {
    const subtasks = getAll(KEYS.subtasks);
    const idx = subtasks.findIndex(s => s.id === id);
    if (idx === -1) return;
    subtasks[idx] = { ...subtasks[idx], isDone: !subtasks[idx].isDone };
    setAll(KEYS.subtasks, subtasks);
  }

  function createProject(name, color) {
    const projects = getAll(KEYS.projects);
    const maxSort = projects.reduce((m, p) => Math.max(m, p.sortOrder), 0);
    const project = {
      id: genId(), name, emoji: '', notes: '',
      color: color || '#0760FB', groupId: null,
      sortOrder: maxSort + 1, createdAt: Date.now(),
      backgroundTheme: null,
    };
    projects.push(project);
    setAll(KEYS.projects, projects);
    return project;
  }

  function deleteProject(id) {
    let projects = getAll(KEYS.projects);
    projects = projects.filter(p => p.id !== id);
    setAll(KEYS.projects, projects);
    const tasks = getAll(KEYS.tasks);
    setAll(KEYS.tasks, tasks.map(t => t.projectId === id ? { ...t, projectId: null } : t));
  }

  function dismissDeclutter(id) {
    const tasks = getAll(KEYS.tasks);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return;
    tasks[idx] = { ...tasks[idx], declutterDismissedAt: Date.now() };
    setAll(KEYS.tasks, tasks);
  }

  function searchTasks(query) {
    if (!query.trim()) return [];
    const lower = query.toLowerCase();
    return getAll(KEYS.tasks).filter(t => {
      if (t.title.toLowerCase().includes(lower)) return true;
      if (t.notes && t.notes.toLowerCase().includes(lower)) return true;
      return false;
    });
  }

  function seedDemoData() {
    const settings = getAll(KEYS.settings);
    if (settings.find(s => s.key === 'hasSeeded')) return;

    const now = Date.now();
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const todayEnd = today.getTime();
    const yesterday = todayEnd - 86400000;
    const tomorrow = todayEnd + 86400000;
    const nextWeek = todayEnd + 86400000 * 5;

    const p1Id = genId(), p2Id = genId(), p3Id = genId();

    setAll(KEYS.projects, [
      { id: p1Id, name: 'Work', emoji: '', notes: '', color: '#0760FB', groupId: null, sortOrder: 1, createdAt: now, backgroundTheme: null },
      { id: p2Id, name: 'Personal', emoji: '', notes: '', color: '#7159FF', groupId: null, sortOrder: 2, createdAt: now, backgroundTheme: null },
      { id: p3Id, name: 'Shopping', emoji: '', notes: '', color: '#FF9500', groupId: null, sortOrder: 3, createdAt: now, backgroundTheme: null },
    ]);

    const t1 = genId(), t2 = genId(), t3 = genId(), t4 = genId();
    const t5 = genId(), t6 = genId(), t7 = genId(), t8 = genId();

    setAll(KEYS.tasks, [
      { id: t1, title: 'Review project proposal', createdAt: now - 90000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: true, projectId: p1Id, tags: [], notes: 'Check the budget section carefully', lastInteractedAt: now },
      { id: t2, title: 'Send weekly report', createdAt: now - 80000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: false, projectId: p1Id, tags: [], notes: '', lastInteractedAt: now },
      { id: t3, title: 'Buy groceries', createdAt: now - 60000, dueDate: todayEnd, completedAt: null, isFocus: true, isImportant: false, projectId: p3Id, tags: [], notes: 'Check the pantry first', lastInteractedAt: now },
      { id: t4, title: 'Update team documentation', createdAt: now - 70000, dueDate: tomorrow, completedAt: null, isFocus: false, isImportant: false, projectId: p1Id, tags: [], notes: '', lastInteractedAt: now },
      { id: t5, title: 'Schedule dentist appointment', createdAt: now - 50000, dueDate: yesterday, completedAt: null, isFocus: false, isImportant: true, projectId: p2Id, tags: [], notes: '', lastInteractedAt: now },
      { id: t6, title: 'Read a new book chapter', createdAt: now - 40000, dueDate: null, completedAt: null, isFocus: false, isImportant: false, projectId: null, tags: [], notes: 'Currently reading Atomic Habits', lastInteractedAt: now },
      { id: t7, title: 'Call the plumber', createdAt: now - 35000, dueDate: tomorrow, completedAt: null, isFocus: false, isImportant: false, projectId: p2Id, tags: [], notes: 'Kitchen sink is leaking', lastInteractedAt: now },
      { id: t8, title: 'Plan weekend trip', createdAt: now - 32000, dueDate: nextWeek, completedAt: null, isFocus: false, isImportant: false, projectId: p2Id, tags: [], notes: '', lastInteractedAt: now },
    ]);

    setAll(KEYS.subtasks, [
      { id: genId(), title: 'Read through proposal', isDone: true, taskId: t1 },
      { id: genId(), title: 'Add feedback notes', isDone: false, taskId: t1 },
      { id: genId(), title: 'Check budget numbers', isDone: false, taskId: t1 },
      { id: genId(), title: 'Milk', isDone: false, taskId: t3 },
      { id: genId(), title: 'Eggs', isDone: false, taskId: t3 },
      { id: genId(), title: 'Bread', isDone: false, taskId: t3 },
    ]);

    settings.push({ key: 'hasSeeded', value: 'true' });
    setAll(KEYS.settings, settings);
  }

  // Date formatting
  function formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function toInputDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fromInputDate(val) {
    if (!val) return null;
    const d = new Date(val + 'T23:59:59');
    return d.getTime();
  }

  // Rendering
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SVG_TAGS = new Set(['svg', 'path', 'polyline', 'circle', 'line', 'rect', 'g', 'text', 'polygon']);

  function el(tag, attrs, ...children) {
    const isSvg = SVG_TAGS.has(tag);
    const e = isSvg ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (k === 'className') { if (isSvg) e.setAttribute('class', v); else e.className = v; }
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
        else e.setAttribute(k, v);
      });
    }
    children.flat().forEach(c => {
      if (c == null) return;
      if (typeof c === 'string' || typeof c === 'number') e.appendChild(document.createTextNode(c));
      else e.appendChild(c);
    });
    return e;
  }

  function renderSidebar() {
    const listsNav = document.getElementById('lists-nav');
    listsNav.innerHTML = '';

    const projects = getAllProjects();
    const groups = getListGroups();
    const grouped = {};
    const ungrouped = [];

    projects.forEach(p => {
      if (p.groupId) {
        if (!grouped[p.groupId]) grouped[p.groupId] = [];
        grouped[p.groupId].push(p);
      } else {
        ungrouped.push(p);
      }
    });

    groups.forEach(g => {
      const header = el('div', { className: 'nav-group-header' }, g.name);
      listsNav.appendChild(header);
      (grouped[g.id] || []).forEach(p => {
        listsNav.appendChild(renderListNavItem(p));
      });
    });

    ungrouped.forEach(p => {
      if (p.name === 'Inbox') return;
      listsNav.appendChild(renderListNavItem(p));
    });

    // Counts
    const todayCount = document.getElementById('today-count');
    const inboxCount = document.getElementById('inbox-count');
    const tc = getTodayTasks().length;
    const ic = getInboxTasks().length;
    todayCount.textContent = tc > 0 ? tc : '';
    inboxCount.textContent = ic > 0 ? ic : '';

    // Active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active',
        (item.dataset.view === state.view && !state.viewId) ||
        (item.dataset.projectId === state.viewId)
      );
    });
  }

  function renderListNavItem(p) {
    const count = getAll(KEYS.tasks).filter(t => t.projectId === p.id && !t.completedAt).length;
    const btn = el('button', {
      className: 'nav-item' + (state.viewId === p.id ? ' active' : ''),
      onClick: () => { state.view = 'project'; state.viewId = p.id; render(); closeSidebar(); }
    },
      el('span', { className: 'list-color-dot', style: { background: p.color } }),
      el('span', { className: 'nav-label' }, p.name),
      count > 0 ? el('span', { className: 'nav-count' }, String(count)) : null
    );
    btn.dataset.projectId = p.id;
    return btn;
  }

  function renderTaskList() {
    const listEl = document.getElementById('task-list');
    const emptyEl = document.getElementById('empty-state');
    listEl.innerHTML = '';

    let tasks = [];
    let sections = [];
    const titleEl = document.getElementById('main-title');
    const focusWrap = document.getElementById('focus-toggle-wrap');
    const focusMsg = document.getElementById('focus-message');

    focusWrap.classList.toggle('hidden', state.view !== 'today');
    focusMsg.classList.toggle('hidden', !state.focusMode || state.view !== 'today');

    if (state.searchQuery) {
      titleEl.textContent = 'Search';
      tasks = searchTasks(state.searchQuery);
      sections = tasks.length > 0 ? [{ title: 'Results', tasks }] : [];
    } else if (state.view === 'today') {
      titleEl.textContent = 'Today';
      const focus = getFocusTasks();
      const today = getTodayTasks().filter(t => !focus.some(f => f.id === t.id));

      if (state.focusMode) {
        sections = focus.length > 0 ? [{ title: "Today's Priorities", tasks: focus, type: 'focus' }] : [];
      } else {
        if (focus.length > 0) sections.push({ title: 'Top 3 Focus', tasks: focus, type: 'focus', count: focus.length + '/3' });
        if (today.length > 0) sections.push({ title: 'Today', tasks: today, type: 'today' });
      }
    } else if (state.view === 'inbox') {
      titleEl.textContent = 'Inbox';
      tasks = getInboxTasks();
      sections = tasks.length > 0 ? [{ title: 'Inbox', tasks }] : [];
    } else if (state.view === 'upcoming') {
      titleEl.textContent = 'Upcoming';
      tasks = getUpcomingTasks();
      sections = tasks.length > 0 ? [{ title: 'Upcoming', tasks }] : [];
    } else if (state.view === 'someday') {
      titleEl.textContent = 'Someday';
      tasks = getSomedayTasks();
      sections = tasks.length > 0 ? [{ title: 'Someday', tasks }] : [];
    } else if (state.view === 'logbook') {
      titleEl.textContent = 'Logbook';
      tasks = getCompletedTasks().slice(0, 50);
      sections = tasks.length > 0 ? [{ title: 'Completed', tasks }] : [];
    } else if (state.view === 'project') {
      const project = getProject(state.viewId);
      titleEl.textContent = project ? project.name : 'List';
      tasks = state.viewId ? getProjectTasks(state.viewId) : [];
      sections = tasks.length > 0 ? [{ title: project ? project.name : 'Tasks', tasks }] : [];
    }

    if (sections.length === 0) {
      emptyEl.classList.remove('hidden');
      listEl.classList.add('hidden');
      const emptyTitle = emptyEl.querySelector('.empty-title');
      const emptySub = emptyEl.querySelector('.empty-subtitle');
      if (state.view === 'today' && state.focusMode) {
        emptyTitle.textContent = 'No priorities selected';
        emptySub.textContent = 'Turn off Focus to see all tasks';
      } else if (state.view === 'logbook') {
        emptyTitle.textContent = 'Nothing completed yet';
        emptySub.textContent = 'Completed tasks will appear here';
      } else {
        emptyTitle.textContent = 'All clear';
        emptySub.textContent = 'Nothing here yet';
      }
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.classList.remove('hidden');

    sections.forEach(section => {
      const header = el('div', { className: 'task-section-header' },
        el('div', { className: 'task-section-title' },
          section.type === 'focus' ? el('span', null, '🎯') : null,
          section.title
        ),
        section.count ? el('span', { className: 'task-section-count' }, section.count) : null
      );
      listEl.appendChild(header);

      section.tasks.forEach(task => {
        listEl.appendChild(renderTaskRow(task));
      });
    });
  }

  function renderTaskRow(task) {
    const isCompleted = !!task.completedAt;
    const project = task.projectId ? getProject(task.projectId) : null;
    const showFocus = state.view === 'today' && !state.focusMode;

    const row = el('div', {
      className: 'task-row' + (isCompleted ? ' completed' : '') + (state.selectedTaskId === task.id ? ' selected' : ''),
      onClick: (e) => {
        if (e.target.closest('.task-checkbox') || e.target.closest('.task-focus-btn')) return;
        state.selectedTaskId = task.id;
        renderDetail();
        render();
      }
    },
      task.isFocus ? el('div', { className: 'priority-dot' }) : null,
      el('div', {
        className: 'task-checkbox' + (isCompleted ? ' checked' : ''),
        onClick: (e) => {
          e.stopPropagation();
          if (isCompleted) { uncompleteTask(task.id); }
          else {
            const wasFocusBefore = getFocusTasks().length;
            completeTask(task.id);
            const focusAfter = getFocusTasks().length;
            if (wasFocusBefore > 0 && focusAfter === 0) {
              setTimeout(() => triggerCalmCompletion(), 300);
            }
          }
          render();
        }
      },
        el('svg', { viewBox: '0 0 24 24' }, el('polyline', { points: '20 6 9 17 4 12' }))
      ),
      el('div', { className: 'task-body' },
        el('div', { className: 'task-title' }, task.title),
        el('div', { className: 'task-meta' },
          task.dueDate ? el('span', { className: 'task-meta-item' }, '📅 ' + formatDate(task.dueDate)) : null,
          project ? el('span', { className: 'task-meta-item' }, '📁 ' + project.name) : null
        )
      ),
      showFocus ? el('button', {
        className: 'task-focus-btn' + (task.isFocus ? ' active' : ''),
        title: task.isFocus ? 'Remove from focus' : 'Add to focus',
        onClick: (e) => {
          e.stopPropagation();
          const ok = toggleFocus(task.id);
          if (!ok) alert('You can only have 3 focus tasks.');
          render();
        }
      }, task.isFocus ? '★' : '☆') : null
    );

    return row;
  }

  function renderDetail() {
    const panel = document.getElementById('detail-panel');
    const content = document.getElementById('detail-content');

    if (!state.selectedTaskId) {
      panel.classList.add('hidden');
      return;
    }

    const tasks = getAll(KEYS.tasks);
    const task = tasks.find(t => t.id === state.selectedTaskId);
    if (!task) {
      panel.classList.add('hidden');
      state.selectedTaskId = null;
      return;
    }

    panel.classList.remove('hidden');
    content.innerHTML = '';

    const titleInput = el('input', {
      className: 'detail-title-input',
      value: task.title,
      placeholder: 'Task title',
      onBlur: (e) => {
        if (e.target.value.trim() && e.target.value !== task.title) {
          updateTask(task.id, { title: e.target.value.trim() });
          renderTaskList();
          renderSidebar();
        }
      }
    });
    content.appendChild(titleInput);

    const projects = getAllProjects();
    const dateSection = el('div', { className: 'detail-section' },
      el('div', { className: 'detail-row' },
        el('span', { className: 'detail-row-label' }, 'Due'),
        el('input', {
          type: 'date',
          value: toInputDate(task.dueDate),
          onChange: (e) => {
            updateTask(task.id, { dueDate: fromInputDate(e.target.value) });
            render();
          }
        })
      ),
      el('div', { className: 'detail-row' },
        el('span', { className: 'detail-row-label' }, 'List'),
        (() => {
          const sel = el('select', {
            onChange: (e) => {
              updateTask(task.id, { projectId: e.target.value || null });
              render();
            }
          },
            el('option', { value: '' }, 'None'),
            ...projects.map(p => {
              const opt = el('option', { value: p.id }, p.name);
              if (task.projectId === p.id) opt.selected = true;
              return opt;
            })
          );
          return sel;
        })()
      )
    );
    content.appendChild(dateSection);

    const notesSection = el('div', { className: 'detail-section' },
      el('div', { className: 'detail-label' }, 'Notes'),
      el('textarea', {
        className: 'detail-notes',
        placeholder: 'Add notes...',
        value: task.notes || '',
        onBlur: (e) => {
          if (e.target.value !== (task.notes || '')) {
            updateTask(task.id, { notes: e.target.value });
          }
        }
      })
    );
    content.appendChild(notesSection);

    // Subtasks
    const subtasks = getSubtasks(task.id);
    const subtaskSection = el('div', { className: 'detail-section' },
      el('div', { className: 'detail-label' }, 'Subtasks'),
      el('div', { className: 'subtask-list' },
        ...subtasks.map(sub =>
          el('div', { className: 'subtask-row' + (sub.isDone ? ' done' : '') },
            el('div', {
              className: 'subtask-check' + (sub.isDone ? ' checked' : ''),
              onClick: () => { toggleSubtask(sub.id); renderDetail(); }
            },
              el('svg', { viewBox: '0 0 24 24' }, el('polyline', { points: '20 6 9 17 4 12' }))
            ),
            el('span', { className: 'subtask-title' }, sub.title)
          )
        ),
        el('input', {
          className: 'add-subtask-input',
          placeholder: 'Add subtask...',
          onKeydown: (e) => {
            if (e.key === 'Enter' && e.target.value.trim()) {
              createSubtask(e.target.value.trim(), task.id);
              e.target.value = '';
              renderDetail();
            }
          }
        })
      )
    );
    content.appendChild(subtaskSection);

    // Actions
    const actions = el('div', { className: 'detail-actions' },
      el('button', {
        className: 'btn-danger',
        onClick: () => {
          if (confirm('Delete "' + task.title + '"?')) {
            deleteTask(task.id);
            state.selectedTaskId = null;
            render();
          }
        }
      },
        el('svg', { width: '16', height: '16', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' },
          el('polyline', { points: '3 6 5 6 21 6' }),
          el('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' })
        ),
        'Delete task'
      )
    );
    content.appendChild(actions);

    // Fix textarea value (can't use 'value' attr)
    const textarea = content.querySelector('.detail-notes');
    if (textarea) textarea.value = task.notes || '';
    titleInput.value = task.title;
  }

  function render() {
    renderSidebar();
    renderTaskList();
    updateFocusToggle();
    renderDetail();
  }

  function updateFocusToggle() {
    const btn = document.getElementById('focus-toggle');
    btn.classList.toggle('active', state.focusMode);
  }

  function closeSidebar() {
    state.sidebarOpen = false;
    document.getElementById('sidebar').classList.remove('open');
    const backdrop = document.querySelector('.sidebar-backdrop');
    if (backdrop) backdrop.remove();
  }

  function openSidebar() {
    state.sidebarOpen = true;
    document.getElementById('sidebar').classList.add('open');
    const backdrop = el('div', {
      className: 'sidebar-backdrop',
      onClick: closeSidebar
    });
    document.body.appendChild(backdrop);
  }

  // Modals
  function showModal(content) {
    const overlay = document.getElementById('modal-overlay');
    const container = document.getElementById('modal-content');
    container.innerHTML = '';
    container.appendChild(content);
    overlay.classList.remove('hidden');
    overlay.onclick = (e) => {
      if (e.target === overlay) overlay.classList.add('hidden');
    };
  }

  function hideModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  function showNewTaskModal() {
    let projectId = null;
    let dueDate = null;

    if (state.view === 'today') {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      dueDate = today.getTime();
    } else if (state.view === 'project' && state.viewId) {
      projectId = state.viewId;
    }

    const content = el('div', null,
      el('h3', { className: 'modal-title' }, 'New Task'),
      el('input', {
        className: 'modal-input',
        placeholder: 'What needs to be done?',
        id: 'new-task-input',
        onKeydown: (e) => {
          if (e.key === 'Enter') submitNewTask();
        }
      }),
      el('button', {
        className: 'btn-primary',
        onClick: submitNewTask,
      }, state.view === 'today' ? 'Add to Today' : 'Add Task')
    );

    showModal(content);
    setTimeout(() => document.getElementById('new-task-input')?.focus(), 100);

    function submitNewTask() {
      const input = document.getElementById('new-task-input');
      const title = input?.value.trim();
      if (!title) return;
      createTask(title, projectId, dueDate);
      hideModal();
      render();
    }
  }

  function showNewListModal() {
    const colors = ['#0760FB', '#7159FF', '#FF5D39', '#FFC734', '#34C759', '#FF9500', '#FF2D55', '#5856D6', '#00C7BE', '#AF52DE', '#8E8E93', '#007AFF'];
    let selectedColor = '#0760FB';

    const colorGrid = el('div', { className: 'color-grid' },
      ...colors.map(c => {
        const dot = el('div', {
          className: 'color-dot' + (c === selectedColor ? ' active' : ''),
          style: { background: c },
          onClick: () => {
            selectedColor = c;
            colorGrid.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
          }
        });
        return dot;
      })
    );

    const content = el('div', null,
      el('h3', { className: 'modal-title' }, 'New List'),
      el('input', {
        className: 'modal-input',
        placeholder: 'List name',
        id: 'new-list-input',
        onKeydown: (e) => { if (e.key === 'Enter') submitNewList(); }
      }),
      el('div', { className: 'color-label' }, 'Color'),
      colorGrid,
      el('div', { className: 'btn-row' },
        el('button', { className: 'btn-secondary', onClick: hideModal }, 'Cancel'),
        el('button', { className: 'btn-primary', onClick: submitNewList }, 'Create')
      )
    );

    showModal(content);
    setTimeout(() => document.getElementById('new-list-input')?.focus(), 100);

    function submitNewList() {
      const input = document.getElementById('new-list-input');
      const name = input?.value.trim();
      if (!name) return;
      createProject(name, selectedColor);
      hideModal();
      render();
    }
  }

  // Calm Completion
  function triggerCalmCompletion() {
    const el = document.getElementById('calm-completion');
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('visible'));
    setTimeout(() => {
      el.classList.remove('visible');
      setTimeout(() => el.classList.add('hidden'), 600);
    }, 4000);
  }

  // Priority Ritual
  function showPriorityRitual() {
    const ritual = document.getElementById('priority-ritual');
    const list = document.getElementById('ritual-list');
    const countEl = document.getElementById('ritual-count');
    const doneBtn = document.getElementById('ritual-done');

    const todayTasks2 = getTodayTasks().filter(t => !t.completedAt && !t.isFocus);
    const existingFocus = getFocusTasks();
    let selected = new Set(existingFocus.map(t => t.id));

    function updateRitualUI() {
      countEl.textContent = selected.size + '/3 selected';
      doneBtn.textContent = selected.size > 0 ? 'Done' : 'Skip for now';
      list.querySelectorAll('.ritual-task').forEach(item => {
        const id = item.dataset.taskId;
        item.classList.toggle('selected', selected.has(id));
      });
    }

    list.innerHTML = '';
    todayTasks2.forEach(task => {
      const item = el('div', {
        className: 'ritual-task',
        onClick: () => {
          if (selected.has(task.id)) {
            selected.delete(task.id);
            toggleFocus(task.id);
          } else if (selected.size < 3) {
            if (toggleFocus(task.id)) {
              selected.add(task.id);
            }
          }
          updateRitualUI();
        }
      },
        el('div', { className: 'ritual-check' },
          el('svg', { viewBox: '0 0 24 24' }, el('polyline', { points: '20 6 9 17 4 12' }))
        ),
        el('span', { className: 'ritual-task-text' }, task.title)
      );
      item.dataset.taskId = task.id;
      list.appendChild(item);
    });

    if (todayTasks2.length === 0 && existingFocus.length >= 3) {
      ritual.classList.add('hidden');
      return;
    }

    updateRitualUI();
    ritual.classList.remove('hidden');

    doneBtn.onclick = () => {
      ritual.classList.add('hidden');
      render();
    };
  }

  // Declutter
  function showDeclutterFlow() {
    const stale = getStaleTasks();
    if (stale.length === 0) return;

    let index = 0;

    function showNext() {
      if (index >= stale.length) {
        document.getElementById('declutter-modal').classList.add('hidden');
        render();
        return;
      }
      const task = stale[index];
      document.getElementById('declutter-task-title').textContent = '"' + task.title + '"';
      document.getElementById('declutter-modal').classList.remove('hidden');
    }

    document.querySelectorAll('.declutter-btn').forEach(btn => {
      btn.onclick = () => {
        const action = btn.dataset.action;
        const task = stale[index];
        if (action === 'keep') {
          dismissDeclutter(task.id);
        } else if (action === 'schedule') {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          tomorrow.setHours(23, 59, 59, 999);
          updateTask(task.id, { dueDate: tomorrow.getTime() });
        } else if (action === 'someday') {
          updateTask(task.id, { dueDate: null, projectId: null });
          dismissDeclutter(task.id);
        } else if (action === 'delete') {
          deleteTask(task.id);
        }
        index++;
        showNext();
      };
    });

    document.getElementById('declutter-skip').onclick = () => {
      document.getElementById('declutter-modal').classList.add('hidden');
    };

    showNext();
  }

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(KEYS.theme, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem(KEYS.theme, 'dark');
    }
  }

  // Event listeners
  function initEvents() {
    // Nav items
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
      item.addEventListener('click', () => {
        state.view = item.dataset.view;
        state.viewId = null;
        state.selectedTaskId = null;
        state.searchQuery = '';
        document.getElementById('search-bar').classList.add('hidden');
        document.getElementById('search-input').value = '';
        render();
        closeSidebar();
      });
    });

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    // Focus toggle
    document.getElementById('focus-toggle').addEventListener('click', () => {
      state.focusMode = !state.focusMode;
      localStorage.setItem(KEYS.focusMode, state.focusMode ? 'true' : 'false');
      render();
    });

    // Search
    document.getElementById('search-toggle').addEventListener('click', () => {
      const bar = document.getElementById('search-bar');
      bar.classList.toggle('hidden');
      if (!bar.classList.contains('hidden')) {
        document.getElementById('search-input').focus();
      } else {
        state.searchQuery = '';
        document.getElementById('search-input').value = '';
        render();
      }
    });

    document.getElementById('search-input').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderTaskList();
    });

    document.getElementById('search-close').addEventListener('click', () => {
      document.getElementById('search-bar').classList.add('hidden');
      state.searchQuery = '';
      document.getElementById('search-input').value = '';
      render();
    });

    // Quick add
    document.getElementById('quick-add-btn').addEventListener('click', showNewTaskModal);

    // New list
    document.getElementById('new-list-btn').addEventListener('click', showNewListModal);

    // Sidebar toggle (mobile)
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      if (state.sidebarOpen) closeSidebar();
      else openSidebar();
    });

    // Detail close
    document.getElementById('detail-close').addEventListener('click', () => {
      state.selectedTaskId = null;
      render();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('modal-overlay').classList.contains('hidden')) {
          hideModal();
        } else if (state.selectedTaskId) {
          state.selectedTaskId = null;
          render();
        }
      }
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !isInputFocused()) {
        e.preventDefault();
        showNewTaskModal();
      }
      if (e.key === '/' && !isInputFocused()) {
        e.preventDefault();
        document.getElementById('search-bar').classList.remove('hidden');
        document.getElementById('search-input').focus();
      }
    });
  }

  function isInputFocused() {
    const active = document.activeElement;
    return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
  }

  // Init
  function init() {
    initTheme();
    seedDemoData();

    state.focusMode = localStorage.getItem(KEYS.focusMode) === 'true';

    initEvents();
    render();

    // Priority ritual check
    const todayStr = new Date().toDateString();
    const lastPriorityDate = localStorage.getItem(KEYS.priorityDate);
    if (lastPriorityDate !== todayStr) {
      localStorage.setItem(KEYS.priorityDate, todayStr);
      if (getFocusTasks().length < 3) {
        setTimeout(() => showPriorityRitual(), 500);
      }
    }

    // Declutter check
    setTimeout(() => showDeclutterFlow(), 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
