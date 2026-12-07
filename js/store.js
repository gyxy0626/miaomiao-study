/* ============================================
   喵喵督学 - 数据存储抽象层
   ============================================
   统一数据接口：配置了飞书凭证 → 飞书多维表格；
   未配置 → localStorage 演示模式（自动降级）。
   业务代码只调用 store.xxx，不感知底层实现。
   */
const store = (() => {
  const LS_KEY = 'miaomiao_data_v1';
  const SESSION_KEY = 'miaomiao_session';

  /* ---------- localStorage 底层 ---------- */
  function loadAll() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY)) || null;
    } catch { return null; }
  }
  function saveAll(db) {
    localStorage.setItem(LS_KEY, JSON.stringify(db));
  }
  function ensureDB() {
    let db = loadAll();
    if (!db) {
      db = {
        users: [],
        inviteCodes: [
          { code: 'MM001', status: '未使用', usedBy: '', usedAt: '' },
          { code: 'MM002', status: '未使用', usedBy: '', usedAt: '' },
          { code: 'MM003', status: '未使用', usedBy: '', usedAt: '' },
          { code: 'MM004', status: '未使用', usedBy: '', usedAt: '' },
          { code: 'MM005', status: '未使用', usedBy: '', usedAt: '' }
        ],
        tasks: [],
        categories: [],
        coinLedger: [],
        timerRecords: [],
        focusSessions: [],
        preferences: {}
      };
      saveAll(db);
    }
    return db;
  }

  const useFeishu = () => typeof Feishu !== 'undefined' && Feishu.isConfigured();

  /* ---------- 用户 ---------- */
  async function findUserByPhone(phone) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.users, { phone });
      return rows[0] || null;
    }
    return ensureDB().users.find(u => u.phone === phone) || null;
  }

  async function createUser({ phone, nickname, password, inviteCode }) {
    const createdAt = new Date().toISOString();
    if (useFeishu()) {
      const rec = await Feishu.createRecord(window.FEISHU_CONFIG.tables.users, {
        phone, nickname, password, inviteCode, createdAt
      });
      return { id: rec._rid, phone, nickname, createdAt };
    }
    const db = ensureDB();
    const user = { id: genId('u_'), phone, nickname, password, inviteCode, createdAt };
    db.users.push(user);
    saveAll(db);
    return user;
  }

  /* ---------- 邀请码 ---------- */
  async function validateInviteCode(code) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.inviteCodes, { code });
      if (!rows.length) return { ok: false, msg: '邀请码不存在' };
      if (rows[0].status === '已使用') return { ok: false, msg: '邀请码已被使用' };
      return { ok: true, record: rows[0] };
    }
    const rec = ensureDB().inviteCodes.find(c => c.code === code);
    if (!rec) return { ok: false, msg: '邀请码不存在' };
    if (rec.status === '已使用') return { ok: false, msg: '邀请码已被使用' };
    return { ok: true, record: rec };
  }

  async function markInviteCodeUsed(code, userId) {
    const usedAt = new Date().toISOString();
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.inviteCodes, { code });
      if (rows.length) {
        await Feishu.updateRecord(window.FEISHU_CONFIG.tables.inviteCodes, rows[0]._rid, {
          status: '已使用', usedBy: userId, usedAt
        });
      }
      return;
    }
    const db = ensureDB();
    const rec = db.inviteCodes.find(c => c.code === code);
    if (rec) { rec.status = '已使用'; rec.usedBy = userId; rec.usedAt = usedAt; saveAll(db); }
  }

  /* ---------- 分类 ---------- */
  async function listCategories(userId) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.categories, { userId });
      return rows.map(r => ({ id: r._rid, name: r.name, builtin: !!r.builtin }));
    }
    let cats = ensureDB().categories.filter(c => c.userId === userId);
    if (!cats.length) {
      const db = ensureDB();
      cats = DEFAULT_CATEGORIES.map((name, i) => ({
        id: genId('c_'), userId, name, builtin: true, order: i
      }));
      db.categories.push(...cats);
      saveAll(db);
    }
    return cats;
  }

  async function createCategory(userId, name) {
    if (useFeishu()) {
      const rec = await Feishu.createRecord(window.FEISHU_CONFIG.tables.categories, {
        userId, name, builtin: false, createdAt: new Date().toISOString()
      });
      return { id: rec._rid, name, builtin: false };
    }
    const db = ensureDB();
    const cat = { id: genId('c_'), userId, name, builtin: false };
    db.categories.push(cat);
    saveAll(db);
    return cat;
  }

  async function updateCategory(userId, catId, newName) {
    if (useFeishu()) {
      await Feishu.updateRecord(window.FEISHU_CONFIG.tables.categories, catId, { name: newName });
      return;
    }
    const db = ensureDB();
    const cat = db.categories.find(c => c.id === catId && c.userId === userId);
    if (cat) { cat.name = newName; saveAll(db); }
  }

  /** 删除分类：若有任务引用则阻止（安全预留，待确认口径） */
  async function deleteCategory(userId, catId) {
    const tasks = await listTasks(userId);
    const cat = (await listCategories(userId)).find(c => c.id === catId);
    if (!cat) return { ok: false, msg: '分类不存在' };
    if (cat.builtin) return { ok: false, msg: '预设分类不可删除' };
    const used = tasks.filter(t => t.categoryId === cat.name);
    if (used.length) return { ok: false, msg: '该分类下有任务，暂不能删除' };
    if (useFeishu()) {
      await Feishu.deleteRecord(window.FEISHU_CONFIG.tables.categories, catId);
      return { ok: true };
    }
    const db = ensureDB();
    db.categories = db.categories.filter(c => c.id !== catId);
    saveAll(db);
    return { ok: true };
  }

  /* ---------- 任务 ---------- */
  async function listTasks(userId) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.tasks, { userId });
      return rows.map(r => ({
        id: r._rid, userId, name: r.name, startDate: r.startDate, dueDate: r.dueDate || '',
        priority: r.priority, categoryId: r.category, completed: !!r.completed,
        completedAt: r.completedAt || '', createdAt: r.createdAt || ''
      }));
    }
    return ensureDB().tasks.filter(t => t.userId === userId);
  }

  async function createTask(userId, task) {
    const createdAt = new Date().toISOString();
    if (useFeishu()) {
      const rec = await Feishu.createRecord(window.FEISHU_CONFIG.tables.tasks, {
        userId, name: task.name, startDate: task.startDate, dueDate: task.dueDate || '',
        priority: task.priority, category: task.categoryId,
        completed: false, completedAt: '', createdAt
      });
      return { id: rec._rid, ...task, userId, completed: false, completedAt: '', createdAt };
    }
    const db = ensureDB();
    const t = { id: genId('t_'), userId, ...task, completed: false, completedAt: '', createdAt };
    db.tasks.push(t);
    saveAll(db);
    return t;
  }

  async function updateTask(userId, taskId, patch) {
    if (useFeishu()) {
      const fields = {};
      if (patch.name !== undefined) fields.name = patch.name;
      if (patch.completed !== undefined) {
        fields.completed = patch.completed;
        fields.completedAt = patch.completedAt || '';
      }
      if (patch.dueDate !== undefined) fields.dueDate = patch.dueDate;
      await Feishu.updateRecord(window.FEISHU_CONFIG.tables.tasks, taskId, fields);
      return;
    }
    const db = ensureDB();
    const t = db.tasks.find(x => x.id === taskId && x.userId === userId);
    if (t) Object.assign(t, patch);
    saveAll(db);
  }

  async function deleteTasks(userId, taskIds) {
    if (useFeishu()) {
      await Promise.all(taskIds.map(id => Feishu.deleteRecord(window.FEISHU_CONFIG.tables.tasks, id)));
      return;
    }
    const db = ensureDB();
    db.tasks = db.tasks.filter(t => !(t.userId === userId && taskIds.includes(t.id)));
    saveAll(db);
  }

  /* ---------- 喵币 ---------- */
  async function getCoinBalance(userId) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.coinLedger, { userId });
      return rows.reduce((s, r) => s + (Number(r.delta) || 0), 0);
    }
    return ensureDB().coinLedger
      .filter(l => l.userId === userId)
      .reduce((s, l) => s + l.delta, 0);
  }

  async function addCoinLedger(userId, delta, reason, taskId = '') {
    const createdAt = new Date().toISOString();
    if (useFeishu()) {
      await Feishu.createRecord(window.FEISHU_CONFIG.tables.coinLedger, {
        userId, delta, reason, taskId, createdAt
      });
      return;
    }
    const db = ensureDB();
    db.coinLedger.push({ id: genId('l_'), userId, delta, reason, taskId, createdAt });
    saveAll(db);
  }

  /* ---------- 计时记录 ---------- */
  async function createTimerRecord(userId, rec) {
    if (useFeishu()) {
      await Feishu.createRecord(window.FEISHU_CONFIG.tables.timerRecords, {
        userId, mode: rec.mode, configuredDuration: rec.configuredDuration,
        elapsedSeconds: rec.elapsedSeconds, endedAt: rec.endedAt, result: rec.result
      });
      return;
    }
    const db = ensureDB();
    db.timerRecords.push({ id: genId('tr_'), userId, ...rec });
    saveAll(db);
  }

  /* ---------- 专注会话 ---------- */
  async function createFocusSession(userId, s) {
    if (useFeishu()) {
      await Feishu.createRecord(window.FEISHU_CONFIG.tables.focusSessions, {
        userId, focusSeconds: s.focusSeconds, restSeconds: s.restSeconds,
        startedAt: s.startedAt, endedAt: s.endedAt, status: s.status,
        completedRounds: s.completedRounds, countedFocusSeconds: s.countedFocusSeconds
      });
      return;
    }
    const db = ensureDB();
    db.focusSessions.push({ id: genId('fs_'), userId, ...s });
    saveAll(db);
  }

  /* ---------- 偏好 ---------- */
  async function getPreferences(userId) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.preferences, { userId });
      if (!rows.length) return {};
      try { return JSON.parse(rows[0].data || '{}'); } catch { return {}; }
    }
    return ensureDB().preferences[userId] || {};
  }

  async function setPreferences(userId, prefs) {
    if (useFeishu()) {
      const rows = await Feishu.listRecords(window.FEISHU_CONFIG.tables.preferences, { userId });
      if (rows.length) {
        await Feishu.updateRecord(window.FEISHU_CONFIG.tables.preferences, rows[0]._rid, {
          data: JSON.stringify(prefs)
        });
      } else {
        await Feishu.createRecord(window.FEISHU_CONFIG.tables.preferences, {
          userId, data: JSON.stringify(prefs)
        });
      }
      return;
    }
    const db = ensureDB();
    db.preferences[userId] = prefs;
    saveAll(db);
  }

  /* ---------- 会话（登录态，始终本地） ---------- */
  function setSession(userId) { localStorage.setItem(SESSION_KEY, userId); }
  function getSession() { return localStorage.getItem(SESSION_KEY); }
  function clearSession() { localStorage.removeItem(SESSION_KEY); }

  return {
    findUserByPhone, createUser,
    validateInviteCode, markInviteCodeUsed,
    listCategories, createCategory, updateCategory, deleteCategory,
    listTasks, createTask, updateTask, deleteTasks,
    getCoinBalance, addCoinLedger,
    createTimerRecord, createFocusSession,
    getPreferences, setPreferences,
    setSession, getSession, clearSession,
    isFeishuMode: useFeishu
  };
})();
