/* ============================================
   13 专注结束总结（B版直角优化）
   - 本页所有容器取消圆角（border-radius: 0）
   - 布丁喵举爪欢呼 + "辛苦啦，继续加油！"
   - 三行数据：专注时长 / 完成轮数 / 结束时间
     （只计完整专注阶段；休息与未完成专注不计）
   - 三按钮：再来一轮（直接开新会话）/ 调整方案（→11）
     / 返回学习主页（→04）
   ============================================ */
const FocusSummaryPage = {
  async render(app) {
    const user = await auth.requireLogin();
    if (!user) return this;

    // 读取总结数据（12页写入）
    let data = null;
    try { data = JSON.parse(localStorage.getItem('miaomiao_focus_summary')); } catch {}
    if (!data) {
      // 无总结数据（直接访问）→ 回设置页
      router.go('/focus/setup');
      return this;
    }

    const endedDate = new Date(data.endedAt);
    const scheme = data.scheme || { focus: 25, rest: 5 };

    app.innerHTML = `
      <div class="page summary-page">
        <div class="summary-head">
          <div class="summary-title">${Cat.brandPaw(24)} 专注总结</div>
          <div class="auth-cat" style="padding:8px 0">${Cat.cheer(140)}</div>
          <div class="summary-encourage">辛苦啦，继续加油！</div>
        </div>

        <div class="summary-stats">
          <div class="summary-stat-row">
            <span class="focus-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M6 3 H18 M6 21 H18 M7 3 C7 8 11 9 11 12 C11 15 7 16 7 21 M17 3 C17 8 13 9 13 12 C13 15 17 16 17 21" stroke="#D6A64C" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="summary-stat-label">专注时长</span>
            <span class="summary-stat-val">${fmtMinutes(data.focusMinutes)}</span>
          </div>
          <div class="summary-stat-row">
            <span class="focus-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M4 13 L9.5 18.5 L20 6" stroke="#99AE47" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <span class="summary-stat-label">完成轮数</span>
            <span class="summary-stat-val">${data.completedRounds} 轮</span>
          </div>
          <div class="summary-stat-row">
            <span class="focus-stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9" stroke="#A75B35" stroke-width="2"/>
                <path d="M12 7 V12 L15.5 14" stroke="#A75B35" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="summary-stat-label">结束时间</span>
            <span class="summary-stat-val">${fmtClock(endedDate)}</span>
          </div>
        </div>

        <div class="summary-actions">
          <button class="btn btn-primary" id="btn-again">再来一轮</button>
          <button class="btn btn-soft" id="btn-adjust">调整方案</button>
          <button class="btn btn-soft" id="btn-home">返回学习主页</button>
        </div>
      </div>`;

    const $ = sel => app.querySelector(sel);

    // 再来一轮：直接用本次方案开始新会话，清空统计
    $('#btn-again').addEventListener('click', async () => {
      localStorage.setItem('miaomiao_focus_run', JSON.stringify({
        userId: user.id,
        focusSec: scheme.focus * 60,
        restSec: scheme.rest * 60,
        startedAt: Date.now()
      }));
      localStorage.removeItem('miaomiao_focus_summary');
      router.go('/focus/run');
    });

    // 调整方案 → 11
    $('#btn-adjust').addEventListener('click', () => {
      localStorage.removeItem('miaomiao_focus_summary');
      router.go('/focus/setup');
    });

    // 返回学习主页 → 04
    $('#btn-home').addEventListener('click', () => {
      localStorage.removeItem('miaomiao_focus_summary');
      router.go('/home');
    });

    return this;
  }
};
