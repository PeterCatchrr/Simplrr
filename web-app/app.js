(function() {
  'use strict';

  const KEYS = {
    projects: '@simplrr_projects',
    tasks: '@simplrr_tasks',
    subtasks: '@simplrr_subtasks',
    settings: '@simplrr_settings',
    listGroups: '@simplrr_listGroups',
    tags: '@simplrr_tags',
    profile: '@simplrr_web_profile',
    theme: '@simplrr_web_theme',
    focusMode: '@simplrr_web_focus_mode',
    priorityDate: '@simplrr_web_priority_date',
  };

  const INSPIRATION = {
    quotes: [
      "The secret of getting ahead is getting started.",
      "It is not enough to be busy; so are the ants. The question is: What are we busy about?",
      "Focus on being productive instead of busy.",
      "You don't have to see the whole staircase, just take the first step.",
      "The way to get started is to quit talking and begin doing.",
      "Start where you are. Use what you have. Do what you can.",
      "Do what you can, with what you have, where you are.",
      "Action is the foundational key to all success.",
      "Simplicity is the ultimate sophistication.",
      "The best time to plant a tree was 20 years ago. The second best time is now.",
      "It always seems impossible until it's done.",
      "Small daily improvements over time lead to stunning results.",
      "Progress, not perfection, is what we should be asking of ourselves.",
      "Be faithful in small things because it is in them that your strength lies.",
      "What we achieve inwardly will change outer reality.",
      "The only way to do great work is to love what you do.",
      "Your time is limited, don't waste it living someone else's life.",
      "In the middle of difficulty lies opportunity.",
      "Happiness is not something readymade. It comes from your own actions.",
      "The mind is everything. What you think you become.",
      "Life is what happens when you're busy making other plans.",
      "Twenty years from now you will be more disappointed by the things you didn't do.",
      "The best preparation for tomorrow is doing your best today.",
      "It does not matter how slowly you go as long as you do not stop.",
      "Everything you've ever wanted is on the other side of fear.",
      "Believe you can and you're halfway there.",
      "The only impossible journey is the one you never begin.",
      "We become what we think about most of the time.",
      "What lies behind us and what lies before us are tiny matters compared to what lies within us.",
      "The future belongs to those who believe in the beauty of their dreams.",
      "Success is not final, failure is not fatal: it is the courage to continue that counts.",
      "Strive not to be a success, but rather to be of value.",
      "I have not failed. I've just found 10,000 ways that won't work.",
      "A person who never made a mistake never tried anything new.",
      "The best way to predict the future is to create it.",
      "You are never too old to set another goal or to dream a new dream.",
      "If you want to lift yourself up, lift up someone else.",
      "We may encounter many defeats but we must not be defeated.",
      "The purpose of our lives is to be happy.",
      "Life is really simple, but we insist on making it complicated.",
      "You must be the change you wish to see in the world.",
      "An unexamined life is not worth living.",
      "Turn your wounds into wisdom.",
      "The only limit to our realization of tomorrow is our doubts of today.",
      "When one door of happiness closes, another opens.",
      "Life is a succession of lessons which must be lived to be understood.",
      "The greatest glory in living lies not in never falling, but in rising every time we fall.",
      "In three words I can sum up everything I've learned about life: it goes on.",
      "If life were predictable it would cease to be life.",
      "Life is made of ever so many partings welded together.",
      "Keep your face always toward the sunshine and shadows will fall behind you.",
      "It is during our darkest moments that we must focus to see the light.",
      "Whoever is happy will make others happy too.",
      "Do not go where the path may lead, go instead where there is no path and leave a trail.",
      "Spread love everywhere you go. Let no one ever come to you without leaving happier.",
      "When you reach the end of your rope, tie a knot in it and hang on.",
      "Always remember that you are absolutely unique. Just like everyone else.",
      "The best and most beautiful things in the world cannot be seen or even touched — they must be felt with the heart.",
      "Tell me and I forget. Teach me and I remember. Involve me and I learn.",
      "Only a life lived for others is a life worthwhile.",
      "If you look at what you have in life, you'll always have more.",
      "Embrace the glorious mess that you are.",
      "Be yourself; everyone else is already taken.",
      "Two things are infinite: the universe and human stupidity; and I'm not sure about the universe.",
      "So many books, so little time."
    ],
    verses: [
      { text: "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.", ref: "Jeremiah 29:11" },
      { text: "I can do all things through Christ who strengthens me.", ref: "Philippians 4:13" },
      { text: "Trust in the Lord with all your heart and lean not on your own understanding.", ref: "Proverbs 3:5" },
      { text: "The Lord is my shepherd; I shall not want.", ref: "Psalm 23:1" },
      { text: "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.", ref: "Joshua 1:9" },
      { text: "And we know that in all things God works for the good of those who love him.", ref: "Romans 8:28" },
      { text: "The Lord is my light and my salvation — whom shall I fear?", ref: "Psalm 27:1" },
      { text: "Come to me, all you who are weary and burdened, and I will give you rest.", ref: "Matthew 11:28" },
      { text: "But those who hope in the Lord will renew their strength. They will soar on wings like eagles.", ref: "Isaiah 40:31" },
      { text: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.", ref: "Philippians 4:6" },
      { text: "The Lord is close to the brokenhearted and saves those who are crushed in spirit.", ref: "Psalm 34:18" },
      { text: "For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.", ref: "John 3:16" },
      { text: "He has made everything beautiful in its time.", ref: "Ecclesiastes 3:11" },
      { text: "Cast all your anxiety on him because he cares for you.", ref: "1 Peter 5:7" },
      { text: "The Lord will fight for you; you need only to be still.", ref: "Exodus 14:14" },
      { text: "Delight yourself in the Lord, and he will give you the desires of your heart.", ref: "Psalm 37:4" },
      { text: "Be still, and know that I am God.", ref: "Psalm 46:10" },
      { text: "For where two or three gather in my name, there am I with them.", ref: "Matthew 18:20" },
      { text: "This is the day the Lord has made; let us rejoice and be glad in it.", ref: "Psalm 118:24" },
      { text: "Love is patient, love is kind. It does not envy, it does not boast, it is not proud.", ref: "1 Corinthians 13:4" },
      { text: "Commit to the Lord whatever you do, and he will establish your plans.", ref: "Proverbs 16:3" },
      { text: "The Lord is my strength and my shield; my heart trusts in him, and he helps me.", ref: "Psalm 28:7" },
      { text: "But the fruit of the Spirit is love, joy, peace, forbearance, kindness, goodness, faithfulness, gentleness and self-control.", ref: "Galatians 5:22-23" },
      { text: "I have told you these things, so that in me you may have peace. In this world you will have trouble. But take heart! I have overcome the world.", ref: "John 16:33" },
      { text: "The name of the Lord is a fortified tower; the righteous run to it and are safe.", ref: "Proverbs 18:10" },
      { text: "No weapon forged against you will prevail.", ref: "Isaiah 54:17" },
      { text: "Do everything in love.", ref: "1 Corinthians 16:14" },
      { text: "Therefore, if anyone is in Christ, the new creation has come: The old has gone, the new is here!", ref: "2 Corinthians 5:17" },
      { text: "I have been crucified with Christ and I no longer live, but Christ lives in me.", ref: "Galatians 2:20" },
      { text: "And now these three remain: faith, hope and love. But the greatest of these is love.", ref: "1 Corinthians 13:13" },
      { text: "Consider it pure joy, my brothers and sisters, whenever you face trials of many kinds.", ref: "James 1:2" },
      { text: "For we walk by faith, not by sight.", ref: "2 Corinthians 5:7" },
      { text: "God is our refuge and strength, an ever-present help in trouble.", ref: "Psalm 46:1" },
      { text: "The joy of the Lord is your strength.", ref: "Nehemiah 8:10" },
      { text: "In all your ways submit to him, and he will make your paths straight.", ref: "Proverbs 3:6" },
      { text: "Let all that you do be done in love.", ref: "1 Corinthians 16:14" },
      { text: "Have I not commanded you? Be strong and courageous.", ref: "Joshua 1:9" },
      { text: "For the Spirit God gave us does not make us timid, but gives us power, love and self-discipline.", ref: "2 Timothy 1:7" },
      { text: "May the God of hope fill you with all joy and peace as you trust in him.", ref: "Romans 15:13" },
      { text: "Wait for the Lord; be strong and take heart and wait for the Lord.", ref: "Psalm 27:14" },
      { text: "But seek first his kingdom and his righteousness, and all these things will be given to you as well.", ref: "Matthew 6:33" },
      { text: "The Lord your God is with you, the Mighty Warrior who saves.", ref: "Zephaniah 3:17" },
      { text: "Peace I leave with you; my peace I give you.", ref: "John 14:27" },
      { text: "Therefore do not worry about tomorrow, for tomorrow will worry about itself.", ref: "Matthew 6:34" },
      { text: "Create in me a pure heart, O God, and renew a steadfast spirit within me.", ref: "Psalm 51:10" },
      { text: "Let your light shine before others, that they may see your good deeds.", ref: "Matthew 5:16" },
      { text: "He gives strength to the weary and increases the power of the weak.", ref: "Isaiah 40:29" },
      { text: "The steadfast love of the Lord never ceases; his mercies never come to an end.", ref: "Lamentations 3:22" },
      { text: "And the peace of God, which transcends all understanding, will guard your hearts and your minds.", ref: "Philippians 4:7" },
      { text: "Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you.", ref: "Ephesians 4:32" },
      { text: "I sought the Lord, and he answered me; he delivered me from all my fears.", ref: "Psalm 34:4" },
      { text: "Every good and perfect gift is from above.", ref: "James 1:17" },
      { text: "The Lord bless you and keep you; the Lord make his face shine on you and be gracious to you.", ref: "Numbers 6:24-25" },
      { text: "He heals the brokenhearted and binds up their wounds.", ref: "Psalm 147:3" },
      { text: "Let us not become weary in doing good, for at the proper time we will reap a harvest if we do not give up.", ref: "Galatians 6:9" },
      { text: "I praise you because I am fearfully and wonderfully made.", ref: "Psalm 139:14" },
      { text: "Though the mountains be shaken and the hills be removed, yet my unfailing love for you will not be shaken.", ref: "Isaiah 54:10" },
      { text: "Be joyful in hope, patient in affliction, faithful in prayer.", ref: "Romans 12:12" },
      { text: "If God is for us, who can be against us?", ref: "Romans 8:31" },
      { text: "Great is the Lord and most worthy of praise; his greatness no one can fathom.", ref: "Psalm 145:3" }
    ]
  };

  const BG_OPTIONS = [
    { key: 'snow', label: 'Snow', file: 'bg-snow.jpg' },
    { key: 'forest', label: 'Forest', file: 'bg-forest.jpg' },
    { key: 'mountain', label: 'Mountain', file: 'bg-mountain.jpg' },
    { key: 'aerial', label: 'Aerial', file: 'bg-aerial.jpg' },
    { key: 'cirques', label: 'Cirques', file: 'bg-cirques.jpg' },
    { key: 'pinstripe', label: 'Pinstripe', file: 'bg-pinstripe.jpg' },
    { key: 'none', label: 'None', file: null },
  ];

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

  function getSetting(key) {
    const settings = getAll(KEYS.settings);
    const s = settings.find(s => s.key === key);
    return s ? s.value : null;
  }

  function setSetting(key, value) {
    const settings = getAll(KEYS.settings);
    const idx = settings.findIndex(s => s.key === key);
    if (idx >= 0) settings[idx].value = value;
    else settings.push({ key, value });
    setAll(KEYS.settings, settings);
  }

  let state = {
    view: 'today',
    viewId: null,
    selectedTaskId: null,
    focusMode: false,
    searchQuery: '',
    sidebarOpen: false,
  };

  function getProfile() { return getObj(KEYS.profile); }

  function saveProfile(data) {
    const existing = getProfile() || {};
    setObj(KEYS.profile, { ...existing, ...data });
  }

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
    const addOnTop = getSetting('addNewOnTop') !== 'false';
    const task = {
      id: genId(), title, createdAt: Date.now(),
      dueDate: dueDate || null, completedAt: null,
      isFocus: false, isImportant: false,
      projectId: projectId || null,
      tags: [], notes: '',
      lastInteractedAt: Date.now(),
    };
    if (addOnTop) tasks.unshift(task);
    else tasks.push(task);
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

  function getDailyIndex(listLen) {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now - start;
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    return dayOfYear % listLen;
  }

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

  function applyBackground() {
    const bgEl = document.getElementById('app-bg-image');
    const bgKey = getSetting('appBackground') || 'snow';
    const opt = BG_OPTIONS.find(o => o.key === bgKey);
    if (!opt || !opt.file) {
      bgEl.style.backgroundImage = '';
      bgEl.className = 'app-bg-image none';
    } else {
      bgEl.style.backgroundImage = 'url(' + opt.file + ')';
      bgEl.className = 'app-bg-image';
    }
  }

  function renderInspirationCard() {
    const card = document.getElementById('inspiration-card');
    if (state.view !== 'today') {
      card.classList.add('hidden');
      return;
    }
    const profile = getProfile();
    const mode = profile?.inspirationMode || 'quote';
    card.classList.remove('hidden');
    card.innerHTML = '';

    if (mode === 'verse') {
      const idx = getDailyIndex(INSPIRATION.verses.length);
      const verse = INSPIRATION.verses[idx];
      card.appendChild(el('div', { className: 'inspiration-header' }, '📖 ', 'Verse of the Day'));
      card.appendChild(el('div', { className: 'inspiration-body' }, '\u201C' + verse.text + '\u201D'));
      card.appendChild(el('div', { className: 'inspiration-ref' }, verse.ref));
    } else {
      const idx = getDailyIndex(INSPIRATION.quotes.length);
      const quote = INSPIRATION.quotes[idx];
      card.appendChild(el('div', { className: 'inspiration-header' }, '☀️ ', 'Quote of the Day'));
      card.appendChild(el('div', { className: 'inspiration-body' }, '\u201C' + quote + '\u201D'));
    }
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

    const todayCount = document.getElementById('today-count');
    const inboxCount = document.getElementById('inbox-count');
    const tc = getTodayTasks().length;
    const ic = getInboxTasks().length;
    todayCount.textContent = tc > 0 ? tc : '';
    inboxCount.textContent = ic > 0 ? ic : '';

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
      onClick: (e) => {
        if (e.target.closest('.list-delete-btn')) return;
        state.view = 'project'; state.viewId = p.id; render(); closeSidebar();
      }
    },
      el('span', { className: 'list-color-dot', style: { background: p.color } }),
      el('span', { className: 'nav-label' }, p.name),
      count > 0 ? el('span', { className: 'nav-count' }, String(count)) : null,
      el('span', {
        className: 'list-delete-btn',
        title: 'Delete list',
        onClick: (e) => {
          e.stopPropagation();
          if (confirm('Delete "' + p.name + '" and move its tasks to Inbox?')) {
            deleteProject(p.id);
            if (state.viewId === p.id) { state.view = 'today'; state.viewId = null; }
            render();
          }
        }
      }, '\u00D7')
    );
    btn.dataset.projectId = p.id;
    return btn;
  }

  function renderTaskList() {
    const listEl = document.getElementById('task-list');
    const emptyEl = document.getElementById('empty-state');
    const settingsPanel = document.getElementById('settings-panel');
    const quickAdd = document.getElementById('quick-add-bar');
    const inspirationCard = document.getElementById('inspiration-card');

    if (state.view === 'settings') {
      listEl.classList.add('hidden');
      emptyEl.classList.add('hidden');
      settingsPanel.classList.remove('hidden');
      quickAdd.classList.add('hidden');
      inspirationCard.classList.add('hidden');
      renderSettings();
      return;
    }

    settingsPanel.classList.add('hidden');
    quickAdd.classList.remove('hidden');
    listEl.innerHTML = '';

    let tasks = [];
    let sections = [];
    const titleEl = document.getElementById('main-title');
    const focusWrap = document.getElementById('focus-toggle-wrap');
    const focusMsg = document.getElementById('focus-message');

    focusWrap.classList.toggle('hidden', state.view !== 'today');
    focusMsg.classList.toggle('hidden', !state.focusMode || state.view !== 'today');

    renderInspirationCard();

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
          section.type === 'focus' ? el('span', null, '\uD83C\uDFAF') : null,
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
        if (e.target.closest('.task-checkbox') || e.target.closest('.task-focus-btn') || e.target.closest('.task-delete-btn')) return;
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
          task.dueDate ? el('span', { className: 'task-meta-item' }, '\uD83D\uDCC5 ' + formatDate(task.dueDate)) : null,
          project ? el('span', { className: 'task-meta-item' }, '\uD83D\uDCC1 ' + project.name) : null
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
      }, task.isFocus ? '\u2605' : '\u2606') : null,
      el('button', {
        className: 'task-delete-btn',
        title: 'Delete task',
        onClick: (e) => {
          e.stopPropagation();
          deleteTask(task.id);
          if (state.selectedTaskId === task.id) state.selectedTaskId = null;
          render();
        }
      }, '\u00D7')
    );

    return row;
  }

  function renderSettings() {
    const panel = document.getElementById('settings-panel');
    panel.innerHTML = '';

    const profile = getProfile() || {};
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const currentBg = getSetting('appBackground') || 'snow';
    const addOnTop = getSetting('addNewOnTop') !== 'false';
    const inspMode = profile.inspirationMode || 'quote';
    const memberDate = profile.createdAt ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '';

    const titleEl = document.getElementById('main-title');
    titleEl.textContent = 'Settings';

    const profileSection = el('div', { className: 'settings-profile' });
    const avatarEl = el('div', { className: 'settings-avatar' });
    if (profile.photoData) {
      const img = el('img', { src: profile.photoData });
      avatarEl.appendChild(img);
    } else {
      avatarEl.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
    }
    const badgeEl = el('div', { className: 'avatar-badge' }, '\uD83D\uDCF7');
    avatarEl.appendChild(badgeEl);
    const fileInput = el('input', { type: 'file', accept: 'image/*', className: 'hidden-file-input' });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        saveProfile({ photoData: ev.target.result });
        renderSettings();
      };
      reader.readAsDataURL(file);
    });
    avatarEl.appendChild(fileInput);
    avatarEl.addEventListener('click', () => fileInput.click());

    profileSection.appendChild(avatarEl);
    profileSection.appendChild(el('div', { className: 'settings-profile-name' }, profile.name || 'Simplrr User'));
    if (memberDate) profileSection.appendChild(el('div', { className: 'settings-member-since' }, 'Member since ' + memberDate));
    panel.appendChild(profileSection);

    const editNameBtn = el('div', { className: 'settings-section' },
      el('div', { className: 'settings-section-title' }, 'Profile'),
      el('div', { className: 'settings-row clickable', onClick: () => {
        const newName = prompt('Your name:', profile.name || '');
        if (newName !== null) {
          saveProfile({ name: newName.trim() || 'You' });
          renderSettings();
        }
      } },
        el('div', { className: 'settings-row-left' },
          el('span', { className: 'settings-row-icon' }, '\u270F\uFE0F'),
          el('span', { className: 'settings-row-label' }, 'Edit Name'),
        ),
        el('div', { className: 'settings-row-value' }, profile.name || 'You', ' \u203A')
      )
    );
    panel.appendChild(editNameBtn);

    const appearanceSection = el('div', { className: 'settings-section' });
    appearanceSection.appendChild(el('div', { className: 'settings-section-title' }, 'Appearance'));

    const darkRow = el('div', { className: 'settings-row' });
    darkRow.appendChild(el('div', { className: 'settings-row-left' },
      el('span', { className: 'settings-row-icon' }, isDark ? '\uD83C\uDF19' : '\u2600\uFE0F'),
      el('span', { className: 'settings-row-label' }, 'Dark Mode'),
    ));
    const darkToggle = createToggle(isDark, (val) => {
      const theme = val ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(KEYS.theme, theme);
      renderSettings();
    });
    darkRow.appendChild(darkToggle);
    appearanceSection.appendChild(darkRow);

    appearanceSection.appendChild(el('div', { className: 'settings-row-divider' }));

    const bgLabel = el('div', { style: { padding: '10px 16px 4px', fontSize: '16px', fontWeight: '500', color: 'var(--text)' } }, 'App Background');
    appearanceSection.appendChild(bgLabel);

    const bgSelector = el('div', { className: 'bg-selector' });
    BG_OPTIONS.forEach(opt => {
      const thumb = el('div', {
        className: 'bg-thumb' + (currentBg === opt.key ? ' active' : ''),
        style: opt.file ? { backgroundImage: 'url(' + opt.file + ')' } : { background: 'var(--surface2)' }
      });
      if (!opt.file) thumb.textContent = '\u2205';
      const optEl = el('div', { className: 'bg-option', onClick: () => {
        setSetting('appBackground', opt.key);
        applyBackground();
        renderSettings();
      } }, thumb, el('span', { className: 'bg-thumb-label' }, opt.label));
      bgSelector.appendChild(optEl);
    });
    appearanceSection.appendChild(bgSelector);
    panel.appendChild(appearanceSection);

    const generalSection = el('div', { className: 'settings-section' });
    generalSection.appendChild(el('div', { className: 'settings-section-title' }, 'General'));

    const topRow = el('div', { className: 'settings-row' });
    topRow.appendChild(el('div', { className: 'settings-row-left' },
      el('span', { className: 'settings-row-icon' }, '\u2B06\uFE0F'),
      el('span', { className: 'settings-row-label' }, 'Add New Tasks on Top'),
    ));
    topRow.appendChild(createToggle(addOnTop, (val) => {
      setSetting('addNewOnTop', val.toString());
      renderSettings();
    }));
    generalSection.appendChild(topRow);
    panel.appendChild(generalSection);

    const inspSection = el('div', { className: 'settings-section' });
    inspSection.appendChild(el('div', { className: 'settings-section-title' }, 'Inspiration'));
    inspSection.appendChild(el('div', { className: 'settings-row clickable', onClick: () => {
      const newMode = inspMode === 'quote' ? 'verse' : 'quote';
      saveProfile({ inspirationMode: newMode });
      renderSettings();
    } },
      el('div', { className: 'settings-row-left' },
        el('span', { className: 'settings-row-icon' }, inspMode === 'verse' ? '\uD83D\uDCD6' : '\u2600\uFE0F'),
        el('span', { className: 'settings-row-label' }, 'Daily Inspiration'),
      ),
      el('div', { className: 'settings-row-value' }, inspMode === 'verse' ? 'Bible Verses' : 'Quotes', ' \u203A')
    ));
    panel.appendChild(inspSection);

    const dataSection = el('div', { className: 'settings-section' });
    dataSection.appendChild(el('div', { className: 'settings-section-title' }, 'Data'));
    dataSection.appendChild(el('div', { className: 'settings-row clickable', onClick: () => {
      const data = {
        tasks: getAll(KEYS.tasks),
        projects: getAll(KEYS.projects),
        subtasks: getAll(KEYS.subtasks),
        settings: getAll(KEYS.settings),
        profile: getProfile(),
      };
      const json = JSON.stringify(data, null, 2);
      try {
        navigator.clipboard.writeText(json);
        alert('Data copied to clipboard!');
      } catch {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'simplrr-export.json'; a.click();
        URL.revokeObjectURL(url);
      }
    } },
      el('div', { className: 'settings-row-left' },
        el('span', { className: 'settings-row-icon' }, '\u2B07\uFE0F'),
        el('span', { className: 'settings-row-label', style: { color: 'var(--accent)' } }, 'Export Data'),
      ),
      el('div', { className: 'settings-row-value' }, '\u203A')
    ));
    dataSection.appendChild(el('div', { className: 'settings-row-divider' }));
    dataSection.appendChild(el('div', { className: 'settings-row clickable danger', onClick: () => {
      showResetModal();
    } },
      el('div', { className: 'settings-row-left' },
        el('span', { className: 'settings-row-icon' }, '\uD83D\uDD04'),
        el('span', { className: 'settings-row-label' }, 'Reset All Data'),
      ),
      el('div', { className: 'settings-row-value' }, '\u203A')
    ));
    panel.appendChild(dataSection);

    const signOutSection = el('div', { className: 'settings-section' });
    signOutSection.appendChild(el('div', { className: 'settings-row clickable danger', onClick: () => {
      if (confirm('Sign out? You\'ll be taken back to the welcome screen. Your data will be kept.')) {
        saveProfile({ hasCompletedOnboarding: false });
        state.view = 'today';
        state.viewId = null;
        showOnboarding();
      }
    } },
      el('div', { className: 'settings-row-left' },
        el('span', { className: 'settings-row-icon' }, '\uD83D\uDEAA'),
        el('span', { className: 'settings-row-label' }, 'Sign Out'),
      ),
      el('div', { className: 'settings-row-value' }, '\u203A')
    ));
    panel.appendChild(signOutSection);

    panel.appendChild(el('div', { className: 'settings-footer' },
      el('div', null, 'Simplrr v1.0.0'),
      el('div', null, 'Made with care')
    ));
  }

  function showResetModal() {
    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    content.innerHTML = '';

    content.appendChild(el('div', { style: { textAlign: 'center', fontSize: '32px', marginBottom: '12px' } }, '\uD83D\uDD04'));
    content.appendChild(el('div', { className: 'modal-title', style: { textAlign: 'center' } }, 'Reset Data'));
    content.appendChild(el('p', { style: { textAlign: 'center', color: 'var(--text2)', fontSize: '15px', marginBottom: '24px', lineHeight: '1.5' } },
      'What would you like to do? This cannot be undone.'));

    content.appendChild(el('button', {
      className: 'btn-primary', style: { background: 'var(--destructive)', marginBottom: '8px' },
      onClick: () => {
        Object.values(KEYS).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem('@simplrr_settings');
        hideModal();
        location.reload();
      }
    }, 'Clear All Data'));

    content.appendChild(el('button', {
      className: 'btn-primary', style: { marginBottom: '12px' },
      onClick: () => {
        Object.values(KEYS).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem('@simplrr_settings');
        hideModal();
        seedDemoData();
        const profile = getProfile();
        if (profile) saveProfile({ hasCompletedOnboarding: true });
        render();
      }
    }, 'Setup Demo Data'));

    content.appendChild(el('button', {
      className: 'btn-secondary',
      onClick: hideModal
    }, 'Cancel'));

    overlay.classList.remove('hidden');
  }

  function createToggle(isOn, onChange) {
    const label = el('label', { className: 'toggle-switch' });
    const input = el('input', { type: 'checkbox' });
    if (isOn) input.checked = true;
    input.addEventListener('change', () => onChange(input.checked));
    const slider = el('span', { className: 'toggle-slider' });
    label.appendChild(input);
    label.appendChild(slider);
    return label;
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
        value: task.notes || '',
        placeholder: 'Add notes...',
        onBlur: (e) => {
          if (e.target.value !== (task.notes || '')) {
            updateTask(task.id, { notes: e.target.value });
          }
        }
      })
    );
    content.appendChild(notesSection);

    const subtasks = getSubtasks(task.id);
    const subtaskSection = el('div', { className: 'detail-section' },
      el('div', { className: 'detail-label' }, 'Subtasks'),
      el('div', { className: 'subtask-list' },
        ...subtasks.map(s => {
          return el('div', { className: 'subtask-row' + (s.isDone ? ' done' : '') },
            el('div', {
              className: 'subtask-check' + (s.isDone ? ' checked' : ''),
              onClick: () => { toggleSubtask(s.id); renderDetail(); }
            },
              el('svg', { viewBox: '0 0 24 24' }, el('polyline', { points: '20 6 9 17 4 12' }))
            ),
            el('span', { className: 'subtask-title' }, s.title)
          );
        })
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
    );
    content.appendChild(subtaskSection);

    const actions = el('div', { className: 'detail-actions' },
      el('button', {
        className: 'btn-danger',
        onClick: () => {
          if (confirm('Delete this task?')) {
            deleteTask(task.id);
            state.selectedTaskId = null;
            render();
          }
        }
      },
        el('svg', { width: '14', height: '14', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' },
          el('polyline', { points: '3 6 5 6 21 6' }),
          el('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' })
        ),
        'Delete'
      )
    );
    content.appendChild(actions);
  }

  function render() {
    renderSidebar();
    renderTaskList();
    renderDetail();

    const focusBtn = document.getElementById('focus-toggle');
    focusBtn.classList.toggle('active', state.focusMode);
  }

  function triggerCalmCompletion() {
    const calm = document.getElementById('calm-completion');
    calm.classList.remove('hidden');
    requestAnimationFrame(() => {
      calm.classList.add('visible');
    });
    setTimeout(() => {
      calm.classList.remove('visible');
      setTimeout(() => calm.classList.add('hidden'), 600);
    }, 2500);
  }

  function showPriorityRitual() {
    const ritualEl = document.getElementById('priority-ritual');
    const listEl = document.getElementById('ritual-list');
    const countEl = document.getElementById('ritual-count');
    const doneBtn = document.getElementById('ritual-done');

    const allTasks = getAll(KEYS.tasks).filter(t => !t.completedAt);
    if (allTasks.length === 0) return;

    const selected = new Set(getFocusTasks().map(t => t.id));

    listEl.innerHTML = '';
    allTasks.forEach(task => {
      const row = el('div', {
        className: 'ritual-task' + (selected.has(task.id) ? ' selected' : ''),
        onClick: () => {
          if (selected.has(task.id)) {
            selected.delete(task.id);
          } else if (selected.size < 3) {
            selected.add(task.id);
          }
          ritualEl.querySelectorAll('.ritual-task').forEach((rt, i) => {
            const tid = allTasks[i].id;
            rt.classList.toggle('selected', selected.has(tid));
          });
          countEl.textContent = selected.size + '/3 selected';
          doneBtn.textContent = selected.size > 0 ? "Let's go" : 'Skip for now';
        }
      },
        el('div', { className: 'ritual-check' },
          el('svg', { viewBox: '0 0 24 24' }, el('polyline', { points: '20 6 9 17 4 12' }))
        ),
        el('span', { className: 'ritual-task-text' }, task.title)
      );
      listEl.appendChild(row);
    });

    countEl.textContent = selected.size + '/3 selected';
    doneBtn.textContent = selected.size > 0 ? "Let's go" : 'Skip for now';

    doneBtn.onclick = () => {
      const tasks = getAll(KEYS.tasks);
      tasks.forEach(t => {
        t.isFocus = selected.has(t.id);
        if (selected.has(t.id)) t.lastInteractedAt = Date.now();
      });
      setAll(KEYS.tasks, tasks);
      ritualEl.classList.add('hidden');
      render();
    };

    ritualEl.classList.remove('hidden');
  }

  function showDeclutterFlow() {
    const stale = getStaleTasks();
    if (stale.length === 0) return;

    let idx = 0;
    function showNext() {
      if (idx >= stale.length) return;
      const task = stale[idx];
      const modal = document.getElementById('declutter-modal');
      const titleEl = document.getElementById('declutter-task-title');
      titleEl.textContent = task.title;

      modal.querySelectorAll('.declutter-btn').forEach(btn => {
        btn.onclick = () => {
          const action = btn.dataset.action;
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
          idx++;
          if (idx < stale.length) {
            showNext();
          } else {
            modal.classList.add('hidden');
            render();
          }
        };
      });

      document.getElementById('declutter-skip').onclick = () => {
        modal.classList.add('hidden');
        render();
      };

      modal.classList.remove('hidden');
    }
    showNext();
  }

  function showNewTaskModal() {
    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    content.innerHTML = '';

    content.appendChild(el('div', { className: 'modal-title' }, 'New Task'));

    const nameInput = el('input', { className: 'modal-input', placeholder: 'What do you need to do?', autofocus: 'true' });
    content.appendChild(nameInput);

    const dateRow = el('div', { style: { marginBottom: '16px' } },
      el('label', { style: { fontSize: '13px', fontWeight: '600', color: 'var(--text2)', display: 'block', marginBottom: '6px' } }, 'Due date (optional)'),
      el('input', { type: 'date', className: 'modal-input', style: { marginBottom: '0' } })
    );
    content.appendChild(dateRow);

    const projects = getAllProjects();
    const projSelect = el('select', { className: 'modal-input' },
      el('option', { value: '' }, 'No list'),
      ...projects.map(p => el('option', { value: p.id }, p.name))
    );
    if (state.view === 'project' && state.viewId) projSelect.value = state.viewId;
    content.appendChild(projSelect);

    const btnRow = el('div', { className: 'btn-row' },
      el('button', { className: 'btn-secondary', onClick: hideModal }, 'Cancel'),
      el('button', { className: 'btn-primary', onClick: () => {
        const title = nameInput.value.trim();
        if (!title) return;
        const dateInput = dateRow.querySelector('input[type="date"]');
        const dueDate = fromInputDate(dateInput.value);
        createTask(title, projSelect.value || null, dueDate);
        hideModal();
        render();
      }}, 'Add Task')
    );
    content.appendChild(btnRow);

    overlay.classList.remove('hidden');
    setTimeout(() => nameInput.focus(), 100);
  }

  function showNewListModal() {
    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    content.innerHTML = '';

    content.appendChild(el('div', { className: 'modal-title' }, 'New List'));

    const nameInput = el('input', { className: 'modal-input', placeholder: 'List name', autofocus: 'true' });
    content.appendChild(nameInput);

    const colors = ['#0760FB', '#7159FF', '#FF9500', '#34C759', '#FF5D39', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFCC00'];
    let selectedColor = colors[0];

    content.appendChild(el('div', { className: 'color-label' }, 'Color'));
    const grid = el('div', { className: 'color-grid' });
    colors.forEach(c => {
      const dot = el('div', {
        className: 'color-dot' + (c === selectedColor ? ' active' : ''),
        style: { background: c },
        onClick: () => {
          selectedColor = c;
          grid.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('active', d.style.background === c));
        }
      });
      grid.appendChild(dot);
    });
    content.appendChild(grid);

    const btnRow = el('div', { className: 'btn-row' },
      el('button', { className: 'btn-secondary', onClick: hideModal }, 'Cancel'),
      el('button', { className: 'btn-primary', onClick: () => {
        const name = nameInput.value.trim();
        if (!name) return;
        const p = createProject(name, selectedColor);
        hideModal();
        state.view = 'project';
        state.viewId = p.id;
        render();
      }}, 'Create')
    );
    content.appendChild(btnRow);

    overlay.classList.remove('hidden');
    setTimeout(() => nameInput.focus(), 100);
  }

  function hideModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  function initTheme() {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  function openSidebar() {
    state.sidebarOpen = true;
    document.getElementById('sidebar').classList.add('open');
    const backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop';
    backdrop.onclick = closeSidebar;
    document.body.appendChild(backdrop);
  }

  function closeSidebar() {
    state.sidebarOpen = false;
    document.getElementById('sidebar').classList.remove('open');
    const backdrop = document.querySelector('.sidebar-backdrop');
    if (backdrop) backdrop.remove();
  }

  function showOnboarding() {
    document.getElementById('onboarding').classList.remove('hidden');
    document.getElementById('app').style.display = 'none';
    initOnboarding();
  }

  function hideOnboarding() {
    document.getElementById('onboarding').classList.add('hidden');
    document.getElementById('app').style.display = 'flex';
  }

  function initOnboarding() {
    let step = 0;
    const totalSteps = 5;
    const slides = document.querySelectorAll('.onboarding-slide');
    const dotsContainer = document.getElementById('onboarding-dots');
    const backBtn = document.getElementById('onboarding-back');
    const nextBtn = document.getElementById('onboarding-next');
    let selectedMode = 'quote';
    let photoData = null;

    dotsContainer.innerHTML = '';
    for (let i = 0; i < totalSteps; i++) {
      dotsContainer.appendChild(el('div', { className: 'onboarding-dot' + (i === 0 ? ' active' : '') }));
    }

    function showStep(s) {
      step = s;
      slides.forEach((sl, i) => sl.classList.toggle('active', i === s));
      dotsContainer.querySelectorAll('.onboarding-dot').forEach((d, i) => d.classList.toggle('active', i === s));
      backBtn.classList.toggle('hidden', s === 0);
      nextBtn.textContent = s === 0 ? "Let's Go!" : s === totalSteps - 1 ? 'Start Simplrring' : 'Continue';
    }

    const inspOpts = document.querySelectorAll('.inspiration-opt');
    inspOpts.forEach(opt => {
      opt.addEventListener('click', () => {
        inspOpts.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        selectedMode = opt.dataset.mode;
      });
    });

    const photoInput = document.getElementById('photo-input');
    const avatarEl = document.getElementById('onboarding-avatar');
    photoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        photoData = ev.target.result;
        avatarEl.innerHTML = '';
        const img = el('img', { src: photoData, style: { width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' } });
        avatarEl.appendChild(img);
        avatarEl.appendChild(photoInput);
        avatarEl.appendChild(el('div', { className: 'avatar-badge' }, '\uD83D\uDCF7'));
      };
      reader.readAsDataURL(file);
    });

    backBtn.onclick = () => { if (step > 0) showStep(step - 1); };
    nextBtn.onclick = () => {
      if (step < totalSteps - 1) {
        showStep(step + 1);
      } else {
        const nameInput = document.getElementById('onboarding-name');
        const name = nameInput.value.trim() || 'You';
        saveProfile({
          name,
          inspirationMode: selectedMode,
          photoData: photoData,
          hasCompletedOnboarding: true,
          createdAt: Date.now(),
        });
        hideOnboarding();
        seedDemoData();
        render();
        setTimeout(() => {
          if (getFocusTasks().length < 3) showPriorityRitual();
        }, 500);
      }
    };

    showStep(0);
  }

  function initEvents() {
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
      item.addEventListener('click', () => {
        state.view = item.dataset.view;
        state.viewId = null;
        state.selectedTaskId = null;
        render();
        closeSidebar();
      });
    });

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const theme = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(KEYS.theme, theme);
    });

    document.getElementById('focus-toggle').addEventListener('click', () => {
      state.focusMode = !state.focusMode;
      localStorage.setItem(KEYS.focusMode, state.focusMode.toString());
      render();
    });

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

    document.getElementById('quick-add-btn').addEventListener('click', showNewTaskModal);
    document.getElementById('new-list-btn').addEventListener('click', showNewListModal);

    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      if (state.sidebarOpen) closeSidebar();
      else openSidebar();
    });

    document.getElementById('detail-close').addEventListener('click', () => {
      state.selectedTaskId = null;
      render();
    });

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

  function init() {
    initTheme();

    const profile = getProfile();
    if (!profile || !profile.hasCompletedOnboarding) {
      showOnboarding();
      return;
    }

    hideOnboarding();
    seedDemoData();

    state.focusMode = localStorage.getItem(KEYS.focusMode) === 'true';

    applyBackground();
    initEvents();
    render();

    const todayStr = new Date().toDateString();
    const lastPriorityDate = localStorage.getItem(KEYS.priorityDate);
    if (lastPriorityDate !== todayStr) {
      localStorage.setItem(KEYS.priorityDate, todayStr);
      if (getFocusTasks().length < 3) {
        setTimeout(() => showPriorityRitual(), 500);
      }
    }

    setTimeout(() => showDeclutterFlow(), 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
