/* ============================================
   12 专注进行中（A+B融合优化版）
   - 无返回键、无暂停；圆盘中央阶段标签+倒计时
   - 布丁喵随阶段：专注=学习 / 休息=喝茶
   - 下方：当前第几轮 / 已完成轮数 / 下一阶段 / 陪伴提示
   - 专注橙圆盘 / 休息绿圆盘
   - 单一操作：结束专注 → 二次确认（继续专注/确认结束→13）
   - 时间戳快照计算；刷新/后台恢复状态
   统计口径（交付文档12节）：
     E=经过秒数, F=专注秒, R=休息秒
     q=floor(E/(F+R)) 已完成整轮; r=E mod (F+R)
     完整专注阶段数 = q + (r≥F ? 1 : 0)
     累计专注时长 = 完整专注阶段数 × F
     当前轮 = q+1; 阶段 = r<F ? 专注 : 休息
   ============================================ */
const FocusRunPage = {
  async render(app) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const $ = sel => app.querySelector(sel);
    const R = 90, CIRC = 2 * Math.PI * R;

    // 读取运行状态（刷新恢复）
    let run = null;
    try { run = JSON.parse(localStorage.getItem('miaomiao_focus_run')); } catch {}
    if (!run || run.userId !== user.id) {
      // 无有效会话 → 回设置页
      router.go('/focus/setup');
      return this;
    }
    const F = run.focusSec, REST = run.restSec, startedAt = run.startedAt;

    let tick = null;
    let lastStage = null;

    /** 时间戳快照计算所有统计（边界一致） */
    function snapshot() {
      const E = Math.floor((Date.now() - startedAt) / 1000);
      const q = Math.floor(E / (F + REST));
      const r = E % (F + REST);
      const stage = r < F ? 'focus' : 'rest';
      const stageRemain = stage === 'focus' ? (F - r) : (F + REST - r);
      const stageTotal = stage === 'focus' ? F : REST;
      return {
        E, q, r, stage, stageRemain, stageTotal,
        currentRound: q + 1,
        completedRounds: q,
        fullFocusStages: q + (r >= F ? 1 : 0),
        countedFocusSec: (q + (r >= F ? 1 : 0)) * F
      };
    }

    function render() {
      const s = snapshot();
      // 阶段标签与倒计时
      const isFocus = s.stage === 'focus';
      $('#stage-tag').textContent = isFocus ? '专注中' : '休息中';
      $('#stage-tag').className = 'focus-stage-tag ' + (isFocus ? 'focus-stage' : 'rest-stage');
      $('#countdown').textContent = fmtMS(s.stageRemain);
      // 圆盘
      const ratio = s.stageTotal ? (s.stageRemain / s.stageTotal) : 1;
      const fg = $('#focus-ring-fg');
      fg.style.strokeDashoffset = CIRC * (1 - ratio);
      fg.setAttribute('class', 'focus-ring-fg ' + (isFocus ? 'focus-stage' : 'rest-stage'));
      // 布丁喵随阶段切换（学习/喝茶）
      if (s.stage !== lastStage) {
        lastStage = s.stage;
        $('#focus-cat').innerHTML = isFocus ? Cat.study(110) : Cat.tea(110);
        if (!isFocus && s.q >= 0) {
          // 专注阶段刚结束进入休息：页面文字提示
          showToast('专注完成，休息一下吧！');
        }
      }
      // 统计行
      $('#stat-round').textContent = `当前第 ${s.currentRound} 轮`;
      $('#stat-done').textContent = `已完成 ${s.completedRounds} 轮`;
      $('#stat-next').textContent = isFocus
        ? `下一阶段：休息 ${Math.round(REST / 60)} 分钟`
        : `下一阶段：专注 ${Math.round(F / 60)} 分钟`;
      $('#stat-companion').textContent = isFocus
        ? '布丁喵陪你一起专注，加油喵！'
        : '喝口茶，放松一下，喵~';
    }

    function startTick() {
      stopTick();
      tick = setInterval(render, 500);
    }
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

    /** 确认结束 → 记录会话 → 13 */
    async function confirmEnd() {
      const s = snapshot();
      const mask = document.createElement('div');
      mask.className = 'modal-center-mask';
      mask.innerHTML = `
        <div class="modal-center" role="alertdialog">
          <div class="modal-title">结束专注？</div>
          <div class="modal-text">结束后将进入总结页，当前未完成的专注阶段不计入时长。</div>
          <div class="modal-actions">
            <button class="btn btn-secondary" id="fe-continue">继续专注</button>
            <button class="btn btn-primary" id="fe-confirm">确认结束</button>
          </div>
        </div>`;
      document.body.appendChild(mask);
      // 继续专注：关闭弹窗，计时照常（不暂停）
      mask.querySelector('#fe-continue').addEventListener('click', () => mask.remove());
      mask.querySelector('#fe-confirm').addEventListener('click', async () => {
        stopTick();
        const endedAt = new Date().toISOString();
        // 记录专注会话（只计完整专注阶段）
        await store.createFocusSession(user.id, {
          focusSeconds: F,
          restSeconds: REST,
          startedAt: new Date(startedAt).toISOString(),
          endedAt,
          status: 'ended',
          completedRounds: s.completedRounds,
          countedFocusSeconds: s.countedFocusSec
        });
        // 传递总结数据
        localStorage.setItem('miaomiao_focus_summary', JSON.stringify({
          focusMinutes: Math.round(s.countedFocusSec / 60),
          completedRounds: s.completedRounds,
          endedAt,
          scheme: { focus: Math.round(F / 60), rest: Math.round(REST / 60) }
        }));
        localStorage.removeItem('miaomiao_focus_run');
        mask.remove();
        router.go('/focus/summary');
      });
      mask.addEventListener('click', e => { if (e.target === mask) mask.remove(); });
    }

    app.innerHTML = `
      <div class="page focus-run-page">
        <div class="focus-stage-label" id="stage-label">专注模式</div>

        <div class="focus-ring-wrap">
          <svg width="220" height="220" viewBox="0 0 220 220">
            <circle class="focus-ring-bg" cx="110" cy="110" r="${R}" fill="none" stroke-width="12"/>
            <circle id="focus-ring-fg" class="focus-ring-fg focus-stage" cx="110" cy="110" r="${R}"
              fill="none" stroke-width="12" stroke-dasharray="${CIRC}" stroke-dashoffset="0"
              transform="rotate(-90 110 110)"/>
          </svg>
          <div class="focus-display">
            <div class="focus-stage-tag focus-stage" id="stage-tag">专注中</div>
            <div class="focus-countdown" id="countdown">00:00</div>
          </div>
        </div>

        <div class="focus-cat-area" id="focus-cat">${Cat.study(110)}</div>

        <div class="focus-stats">
          <div class="focus-stat-row">
            <span class="focus-stat-icon">🚩</span>
            <span class="focus-stat-text" id="stat-round">当前第 1 轮</span>
          </div>
          <div class="focus-stat-row">
            <span class="focus-stat-icon">✅</span>
            <span class="focus-stat-text" id="stat-done">已完成 0 轮</span>
          </div>
          <div class="focus-stat-row">
            <span class="focus-stat-icon">⏳</span>
            <span class="focus-stat-text" id="stat-next">下一阶段：休息 5 分钟</span>
          </div>
        </div>

        <div class="focus-companion">
          <span>🐾</span>
          <span id="stat-companion">布丁喵陪你一起专注，加油喵！</span>
        </div>

        <button class="btn btn-primary focus-end-btn" id="btn-end">结束专注</button>
      </div>`;

    $('#btn-end').addEventListener('click', confirmEnd);

    render();
    startTick();
    // 后台返回时重新校准（visibilitychange）
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) render();
    });

    return {
      destroy() {
        stopTick();
        document.removeEventListener('visibilitychange', render);
      }
    };
  }
};
