/* ============================================
   06 每日待办任务（A版确认稿）+ 07 新增任务弹窗
   布局：home退出键 + 标题/日期/布丁喵/进度
        + 状态筛选 + 分类下拉 + 任务列表
        + 底部固定：新增 / 删除
   交互：勾选完成+2喵币，取消-2；同步日历与进度；
        删除进入多选模式；新增打开07弹窗
   07弹窗：任务名/开始日期/优先级/分类/截止日期
   ============================================ */
const TasksPage = {
  async render(app, query) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const date = (query && query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date))
      ? query.date : todayStr();

    let tasks = [];            // 当日任务
    let categories = [];       // 分类
    let statusFilter = 'all';  // all | done | undone
    let catFilter = 'all';     // 全部=不限分类
    let selectMode = false;    // 多选删除模式
    let selectedIds = new Set();

    const $ = sel => app.querySelector(sel);

    async function refresh() {
      const all = await store.listTasks(user.id);
      tasks = all.filter(t => t.startDate === date);
      categories = await store.listCategories(user.id);
      renderList();
      renderProgress();
    }

    function filteredTasks() {
      return tasks.filter(t => {
        if (statusFilter === 'done' && !t.completed) return false;
        if (statusFilter === 'undone' && t.completed) return false;
        if (catFilter !== 'all' && t.categoryId !== catFilter) return false;
        return true;
      });
    }

    function renderProgress() {
      const done = tasks.filter(t => t.completed).length;
      const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
      $('#task-pct').textContent = pct + '%';
      $('#task-count').textContent = `${done}/${tasks.length}`;
      $('#task-progress-fill').style.width = pct + '%';
    }

    function taskItemHtml(t) {
      const prio = PRIORITY_META[t.priority] || PRIORITY_META.D;
      const checked = t.completed ? 'checked' : '';
      const selCls = selectMode ? 'select-mode' : '';
      const selMark = selectMode && selectedIds.has(t.id) ? 'checked' : '';
      return `
        <div class="task-item ${t.completed ? 'completed' : ''} ${selCls}" data-id="${t.id}">
          <button class="task-check ${selectMode ? selMark : checked}" data-check="${t.id}"
            aria-label="${selectMode ? '选择' : (t.completed ? '取消完成' : '标记完成')}">
            <span class="paw-mark">${Cat.pawMark(16)}</span>
          </button>
          <div class="task-info">
            <div class="task-name">${esc(t.name)}</div>
            <div class="task-meta">
              <span class="prio-badge ${prio.cls}">${prio.label}</span>
              <span class="task-cat">${esc(t.categoryId)}</span>
              ${t.dueDate ? `<span class="task-cat">截止 ${esc(t.dueDate)}</span>` : ''}
            </div>
          </div>
        </div>`;
    }

    function renderList() {
      const list = filteredTasks();
      const container = $('#task-list');
      if (!list.length) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">🐾</div>
            ${tasks.length ? '当前筛选下没有任务' : '今天还没有任务，喵~'}
          </div>`;
      } else {
        container.innerHTML = list.map(taskItemHtml).join('');
      }
      // 绑定勾选/选择
      container.querySelectorAll('.task-check').forEach(el => {
        el.addEventListener('click', async () => {
          const id = el.dataset.check;
          if (selectMode) {
            if (selectedIds.has(id)) selectedIds.delete(id);
            else selectedIds.add(id);
            renderList();
            renderDeleteBar();
            return;
          }
          const t = tasks.find(x => x.id === id);
          if (!t) return;
          const newCompleted = !t.completed;
          await store.updateTask(user.id, id, {
            completed: newCompleted,
            completedAt: newCompleted ? new Date().toISOString() : ''
          });
          // 喵币：完成+2，取消-2（净额一致）
          await store.addCoinLedger(user.id, newCompleted ? 2 : -2,
            newCompleted ? '完成任务' : '取消完成', id);
          t.completed = newCompleted;
          t.completedAt = newCompleted ? new Date().toISOString() : '';
          renderList();
          renderProgress();
          showToast(newCompleted ? '完成啦，+2喵币！' : '已取消完成，-2喵币');
        });
      });
      // 筛选控件状态
      app.querySelectorAll('.segment-btn[data-st]').forEach(b => {
        b.classList.toggle('active', b.dataset.st === statusFilter);
      });
      const catSel = $('#cat-filter');
      catSel.innerHTML = `<option value="all">全部分类</option>` +
        categories.map(c => `<option value="${esc(c.name)}" ${catFilter === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    }

    function renderDeleteBar() {
      const bar = $('#tasks-bottom');
      if (selectMode) {
        bar.innerHTML = `
          <button class="btn btn-outline" id="btn-cancel-sel">取消</button>
          <button class="btn btn-danger" id="btn-confirm-del" ${selectedIds.size ? '' : 'disabled'}>
            删除（${selectedIds.size}）
          </button>`;
        $('#btn-cancel-sel').addEventListener('click', () => {
          selectMode = false; selectedIds.clear(); renderList(); renderBottom();
        });
        $('#btn-confirm-del').addEventListener('click', async () => {
          // 二次确认（破坏性操作）
          showConfirm('确认删除', `将删除选中的 ${selectedIds.size} 项任务，删除后不可恢复。`, async () => {
            await store.deleteTasks(user.id, [...selectedIds]);
            selectMode = false; selectedIds.clear();
            await refresh(); renderBottom();
            showToast('已删除');
          });
        });
      } else {
        bar.innerHTML = `
          <button class="btn btn-primary" id="btn-add">＋ 新增</button>
          <button class="btn btn-outline" id="btn-del">🗑 删除</button>`;
        $('#btn-add').addEventListener('click', () => openAddSheet());
        $('#btn-del').addEventListener('click', () => {
          if (!tasks.length) { showToast('没有可删除的任务'); return; }
          selectMode = true; selectedIds.clear();
          renderList(); renderBottom();
        });
      }
    }
    function renderBottom() { renderDeleteBar(); }

    /* ---------- 07 新增任务弹窗 ---------- */
    function openAddSheet() {
      const mask = document.createElement('div');
      mask.className = 'modal-mask';
      mask.innerHTML = `
        <div class="modal-sheet" role="dialog" aria-label="新增任务">
          <div class="sheet-head">
            <div class="sheet-grabber"></div>
            <div class="sheet-title">新增任务</div>
          </div>
          <div class="field" id="sf-name">
            <label class="field-label" for="task-name">任务名称</label>
            <input class="field-input" id="task-name" maxlength="50" placeholder="要做点什么呢，喵？">
            <div class="field-error" id="se-name"></div>
          </div>
          <div class="field">
            <label class="field-label" for="task-start">开始日期</label>
            <input class="field-input" id="task-start" type="date" value="${date}">
          </div>
          <div class="field">
            <label class="field-label">优先等级</label>
            <div class="prio-options">
              ${['A', 'B', 'C', 'D'].map((p, i) => `
                <button type="button" class="prio-opt ${i === 1 ? 'active' : ''}" data-prio="${p}">${p}</button>`).join('')}
            </div>
          </div>
          <div class="field">
            <label class="field-label">任务分类</label>
            <div class="cat-select-row">
              <select class="field-input" id="task-cat" style="min-height:48px">
                ${categories.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')}
              </select>
              <button type="button" class="cat-manage-btn" id="btn-manage-cat">管理分类</button>
            </div>
          </div>
          <div class="field" id="sf-due">
            <label class="field-label" for="task-due">完成日期（截止日期）</label>
            <input class="field-input" id="task-due" type="date" min="${date}">
            <div class="field-error" id="se-due"></div>
          </div>
          <div class="sheet-actions">
            <button class="btn btn-outline" id="sheet-cancel">取消</button>
            <button class="btn btn-primary" id="sheet-confirm">确认新增</button>
          </div>
        </div>`;

      document.body.appendChild(mask);
      let prio = 'B';
      const sheet = mask.querySelector('.modal-sheet');

      // 优先级单选
      sheet.querySelectorAll('.prio-opt').forEach(b => {
        b.addEventListener('click', () => {
          sheet.querySelectorAll('.prio-opt').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          prio = b.dataset.prio;
        });
      });

      // 截止日期不早于开始日期
      sheet.querySelector('#task-start').addEventListener('change', e => {
        sheet.querySelector('#task-due').min = e.target.value;
      });

      sheet.querySelector('#btn-manage-cat').addEventListener('click', () => openCategoryManager());

      const close = () => mask.remove();
      sheet.querySelector('#sheet-cancel').addEventListener('click', close);
      mask.addEventListener('click', e => { if (e.target === mask) close(); });

      sheet.querySelector('#sheet-confirm').addEventListener('click', async () => {
        const nameEl = sheet.querySelector('#task-name');
        const startEl = sheet.querySelector('#task-start');
        const dueEl = sheet.querySelector('#task-due');
        const catEl = sheet.querySelector('#task-cat');
        const nameErr = sheet.querySelector('#se-name');
        const dueErr = sheet.querySelector('#se-due');
        nameErr.classList.remove('show'); dueErr.classList.remove('show');

        let bad = false;
        if (!nameEl.value.trim()) {
          nameErr.textContent = '请填写任务名称'; nameErr.classList.add('show'); bad = true;
        }
        if (dueEl.value && dueEl.value < startEl.value) {
          dueErr.textContent = '截止日期不能早于开始日期'; dueErr.classList.add('show'); bad = true;
        }
        if (bad) return;

        const btn = sheet.querySelector('#sheet-confirm');
        btn.disabled = true;
        try {
          await store.createTask(user.id, {
            name: nameEl.value.trim(),
            startDate: startEl.value,
            dueDate: dueEl.value || '',
            priority: prio,
            categoryId: catEl.value
          });
          close();
          await refresh();
          showToast('任务已新增');
        } catch (e) {
          showToast('新增失败，请重试');
          btn.disabled = false;
        }
      });
    }

    /* ---------- 分类管理 ---------- */
    function openCategoryManager() {
      const mask = document.createElement('div');
      mask.className = 'modal-mask';
      mask.innerHTML = `
        <div class="modal-sheet" role="dialog" aria-label="管理分类">
          <div class="sheet-head">
            <div class="sheet-grabber"></div>
            <div class="sheet-title">管理分类</div>
          </div>
          <div id="cat-list" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px"></div>
          <div class="field">
            <label class="field-label" for="new-cat-name">新增分类</label>
            <div class="cat-select-row">
              <input class="field-input" id="new-cat-name" maxlength="10" placeholder="分类名称">
              <button type="button" class="cat-manage-btn" id="btn-add-cat">新增</button>
            </div>
          </div>
          <div class="sheet-actions">
            <button class="btn btn-primary" id="cat-done">完成</button>
          </div>
        </div>`;
      document.body.appendChild(mask);
      const listEl = mask.querySelector('#cat-list');

      async function renderCats() {
        categories = await store.listCategories(user.id);
        listEl.innerHTML = categories.map(c => `
          <div class="task-item" style="min-height:52px">
            <div class="task-info"><div class="task-name">${esc(c.name)}</div></div>
            ${c.builtin ? '<span class="text-aux">预设</span>' : `
              <button class="btn-sm btn-outline" data-edit="${c.id}" style="min-height:34px">改名</button>
              <button class="btn-sm btn-danger" data-del="${c.id}" style="min-height:34px">删除</button>`}
          </div>`).join('');

        listEl.querySelectorAll('[data-edit]').forEach(b => {
          b.addEventListener('click', async () => {
            const cat = categories.find(c => c.id === b.dataset.edit);
            const name = prompt('新的分类名称：', cat.name);
            if (name && name.trim() && name.trim() !== cat.name) {
              await store.updateCategory(user.id, cat.id, name.trim());
              await renderCats(); renderList();
            }
          });
        });
        listEl.querySelectorAll('[data-del]').forEach(b => {
          b.addEventListener('click', async () => {
            const res = await store.deleteCategory(user.id, b.dataset.del);
            if (res.ok) { await renderCats(); renderList(); showToast('分类已删除'); }
            else showToast(res.msg);
          });
        });
      }

      mask.querySelector('#btn-add-cat').addEventListener('click', async () => {
        const nameEl = mask.querySelector('#new-cat-name');
        const name = nameEl.value.trim();
        if (!name) { showToast('请输入分类名称'); return; }
        if (categories.some(c => c.name === name)) { showToast('分类已存在'); return; }
        await store.createCategory(user.id, name);
        nameEl.value = '';
        await renderCats(); renderList();
        showToast('分类已新增');
      });

      mask.querySelector('#cat-done').addEventListener('click', () => mask.remove());
      mask.addEventListener('click', e => { if (e.target === mask) mask.remove(); });
      renderCats();
    }

    /* ---------- 二次确认弹窗 ---------- */
    function showConfirm(title, text, onOk) {
      const mask = document.createElement('div');
      mask.className = 'modal-center-mask';
      mask.innerHTML = `
        <div class="modal-center" role="alertdialog" aria-label="${title}">
          <div class="modal-title">${title}</div>
          <div class="modal-text">${text}</div>
          <div class="modal-actions">
            <button class="btn btn-outline" id="cf-cancel">取消</button>
            <button class="btn btn-danger" id="cf-ok">确认</button>
          </div>
        </div>`;
      document.body.appendChild(mask);
      mask.querySelector('#cf-cancel').addEventListener('click', () => mask.remove());
      mask.querySelector('#cf-ok').addEventListener('click', async () => {
        mask.remove();
        await onOk();
      });
      mask.addEventListener('click', e => { if (e.target === mask) mask.remove(); });
    }

    /* ---------- 页面骨架 ---------- */
    app.innerHTML = `
      <div class="page">
        <div class="tasks-head">
          <button class="btn-back" id="btn-home" aria-label="返回主页">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 11 L12 4 L21 11 M5 10 V20 H19 V10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="tasks-title">每日待办</div>
          <div class="tasks-date">${fmtDateCN(date)}</div>
        </div>

        <div class="task-progress-card">
          <div class="task-progress-info">
            <div class="task-progress-label">任务进度 <span id="task-count">0/0</span></div>
            <div class="progress-track"><div class="progress-fill" id="task-progress-fill" style="width:0%"></div></div>
          </div>
          <div class="task-progress-pct" id="task-pct">0%</div>
        </div>

        <div class="segment" role="tablist" aria-label="状态筛选">
          <button class="segment-btn active" data-st="all">全部</button>
          <button class="segment-btn" data-st="done">已完成</button>
          <button class="segment-btn" data-st="undone">未完成</button>
        </div>

        <div class="tasks-cat-row">
          <select class="tasks-filter" id="cat-filter" aria-label="分类筛选"></select>
          <button class="btn-sm btn-outline" id="btn-go-cal" style="min-height:44px">📅 日历</button>
        </div>

        <div class="task-list" id="task-list"></div>

        <div class="tasks-bottom-bar" id="tasks-bottom"></div>
      </div>`;

    $('#btn-home').addEventListener('click', () => router.go('/home'));
    $('#btn-go-cal').addEventListener('click', () => router.go('/calendar?date=' + date));

    app.querySelectorAll('.segment-btn[data-st]').forEach(b => {
      b.addEventListener('click', () => {
        statusFilter = b.dataset.st;
        renderList();
      });
    });
    $('#cat-filter').addEventListener('change', e => {
      catFilter = e.target.value;
      renderList();
    });

    await refresh();
    renderBottom();
    return this;
  }
};
