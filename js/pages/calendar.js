/* ============================================
   05 每日待办日历（确认稿）
   布局：返回 + 年月 + 月份箭头 + 周历 + 月网格
        + 图例 + 底部选中日期/任务数/查看任务
   交互：默认本月当天；箭头切月；点日期仅更新选中
        与底部摘要；查看任务→06
   状态：全部完成=粉红；有未完成=蓝；今日金描边；
        无任务中性色
   ============================================ */
const CalendarPage = {
  async render(app, query) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const today = todayStr();
    // 恢复选中日期（从06返回时恢复，建议项）
    let selected = (query && query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) ? query.date : today;
    let viewYear = parseDate(selected).getFullYear();
    let viewMonth = parseDate(selected).getMonth();
    const allTasks = await store.listTasks(user.id);

    function tasksOfDate(dateStr) {
      return allTasks.filter(t => t.startDate === dateStr);
    }
    function dateStatus(dateStr) {
      const list = tasksOfDate(dateStr);
      if (!list.length) return 'none';
      return list.every(t => t.completed) ? 'done' : 'todo';
    }

    function renderGrid() {
      const cells = monthGrid(viewYear, viewMonth);
      return cells.map(d => {
        const ds = toDateStr(d);
        const inMonth = d.getMonth() === viewMonth;
        const st = dateStatus(ds);
        let cls = 'cal-cell';
        if (!inMonth) cls += ' other-month';
        if (st === 'done') cls += ' done-all';
        if (st === 'todo') cls += ' has-todo';
        if (ds === today) cls += ' today';
        if (ds === selected) cls += ' selected';
        return `<button class="${cls}" data-date="${ds}" aria-label="${ds}">${d.getDate()}</button>`;
      }).join('');
    }

    function renderBottom() {
      const list = tasksOfDate(selected);
      const done = list.filter(t => t.completed).length;
      let countText;
      if (!list.length) countText = '今日暂无任务';
      else countText = `共 ${list.length} 项任务，已完成 ${done} 项`;
      $('#cal-sel-date').textContent = fmtDateCN(selected);
      $('#cal-task-count').textContent = countText;
    }

    function renderAll() {
      $('#cal-month').textContent = `${viewYear}年${viewMonth + 1}月`;
      $('#cal-grid').innerHTML = renderGrid();
      renderBottom();
      // 绑定日期点击
      app.querySelectorAll('.cal-cell').forEach(el => {
        el.addEventListener('click', () => {
          selected = el.dataset.date;
          const d = parseDate(selected);
          viewYear = d.getFullYear();
          viewMonth = d.getMonth();
          renderAll();
        });
      });
    }

    app.innerHTML = `
      <div class="page">
        <div class="topbar">
          <button class="btn-back" id="btn-back" aria-label="返回主页">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="topbar-title">每日待办</div>
          <div style="width:44px"></div>
        </div>

        <div class="cal-head">
          <button class="cal-arrow" id="btn-prev" aria-label="上个月">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="cal-month" id="cal-month"></div>
          <button class="cal-arrow" id="btn-next" aria-label="下个月">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M9 5 L16 12 L9 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>

        <div class="cal-week-row">
          ${['日', '一', '二', '三', '四', '五', '六'].map(w => `<div class="cal-week-cell">${w}</div>`).join('')}
        </div>
        <div class="cal-grid" id="cal-grid"></div>

        <div class="cal-legend">
          <span class="legend-item"><span class="legend-dot" style="background:var(--cal-done-bg)"></span>已全部完成</span>
          <span class="legend-item"><span class="legend-dot" style="background:var(--cal-todo-bg)"></span>未完成</span>
          <span class="legend-item"><span class="legend-dot" style="background:#fff;border:2px solid var(--cal-today-border)"></span>今日</span>
        </div>

        <div class="cal-bottom">
          <div class="cal-selected-date" id="cal-sel-date"></div>
          <div class="cal-task-count" id="cal-task-count"></div>
          <button class="btn btn-primary" id="btn-view-tasks">查看任务</button>
        </div>
      </div>`;

    const $ = sel => app.querySelector(sel);

    $('#btn-back').addEventListener('click', () => router.go('/home'));
    $('#btn-prev').addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      renderAll();
    });
    $('#btn-next').addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderAll();
    });
    // 查看任务 → 06（携带选中日期）
    $('#btn-view-tasks').addEventListener('click', () => {
      router.go('/tasks?date=' + selected);
    });

    renderAll();
    return this;
  }
};
