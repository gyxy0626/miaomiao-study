/* ============================================
   04 学习主页（确认稿）
   布局：顶部喵币/昵称/日期 + 布丁喵学习 + 快捷入口
        + 今日学习进度卡 + 底部暂缓入口
   交互：日期/每日待办→05；计时器→08；专注模式→11；
        喵币→暂缓提示；其他暂缓入口提示"功能暂未开放"
   数据：喵币、昵称、日期、进度来自实际数据
   ============================================ */
const HomePage = {
  async render(app) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const [balance, tasks] = await Promise.all([
      store.getCoinBalance(user.id),
      store.listTasks(user.id)
    ]);
    const today = todayStr();
    const todayTasks = tasks.filter(t => t.startDate === today);
    const doneCount = todayTasks.filter(t => t.completed).length;
    const pct = todayTasks.length ? Math.round(doneCount / todayTasks.length * 100) : 0;

    const quickItems = [
      { icon: '📅', label: '每日待办', action: () => router.go('/calendar') },
      { icon: '📖', label: '学习计划', deferred: true },
      { icon: '⏱️', label: '计时器', action: () => router.go('/timer') },
      { icon: '🎯', label: '专注模式', action: () => router.go('/focus/setup') },
      { icon: '🛍️', label: '喵咪商店', deferred: true }
    ];

    const bottomNav = [
      { icon: '🏅', label: '证书' }, { icon: '❌', label: '错题集' },
      { icon: '🎯', label: '目标' }, { icon: '➕', label: '新增', isAdd: true },
      { icon: '📝', label: '备忘录' }, { icon: '🗒️', label: '便签' },
      { icon: '👤', label: '我的' }
    ];

    app.innerHTML = `
      <div class="page">
        <div class="home-top">
          <div class="home-user">
            <div class="home-nickname">${esc(user.nickname)}</div>
            <button class="home-date" id="btn-date" aria-label="查看每日待办">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="16" rx="3" stroke="currentColor" stroke-width="2"/><path d="M8 3v4M16 3v4M3 10h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              ${fmtDateCN(today)}
            </button>
          </div>
          <button class="coin-badge" id="btn-coin" aria-label="喵币余额，详情暂未开放">
            <svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#D6A64C"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="#FFF3DC" stroke-width="1.6"/><path d="M12 7.5v9M9.5 9.5h5M9.5 14.5h5" stroke="#FFF3DC" stroke-width="1.6" stroke-linecap="round"/></svg>
            ${balance}
          </button>
        </div>

        <div class="home-cat">${Cat.study(150)}</div>

        <div class="home-quick-grid">
          ${quickItems.map((q, i) => `
            <button class="quick-item" data-idx="${i}">
              <span class="quick-icon">${q.icon}</span>${q.label}
              <span class="quick-arrow">›</span>
            </button>`).join('')}
        </div>

        <div class="home-progress-card">
          <div class="home-progress-head">
            <div class="home-progress-title">今日学习进度</div>
            <div class="home-progress-num">${doneCount}/${todayTasks.length} · ${pct}%</div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>

        <div class="home-bottom-nav">
          ${bottomNav.map((n, i) => `
            <button class="bottom-nav-item" data-nav="${i}">
              <span class="nav-icon">${n.icon}</span>${n.label}
            </button>`).join('')}
        </div>
      </div>`;

    const $ = sel => app.querySelector(sel);

    // 快捷入口
    app.querySelectorAll('.quick-item').forEach(el => {
      el.addEventListener('click', () => {
        const q = quickItems[Number(el.dataset.idx)];
        if (q.deferred) showToast('功能暂未开放，敬请期待');
        else q.action();
      });
    });

    // 日期 → 05 日历
    $('#btn-date').addEventListener('click', () => router.go('/calendar'));

    // 喵币详情：暂缓
    $('#btn-coin').addEventListener('click', () => showToast('喵币详情功能暂未开放'));

    // 底部暂缓入口
    app.querySelectorAll('.bottom-nav-item').forEach(el => {
      el.addEventListener('click', () => {
        const n = bottomNav[Number(el.dataset.nav)];
        if (n.isAdd) {
          showToast('全局新增入口含义待确认，请到每日待办中新增');
        } else {
          showToast('功能暂未开放，敬请期待');
        }
      });
    });

    return this;
  }
};
