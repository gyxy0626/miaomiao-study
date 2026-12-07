/* ============================================
   08 计时器（三态确认稿）
   - 正计时从00:00累计（HH:MM:SS）；倒计时预设15/25/30/45/60+自定义
   - 三态：待机(开始) / 运行(暂停/结束/重置) / 暂停(继续/结束/重置)
   - 时间戳计算，非setInterval次数；暂停冻结累计值
   - 切换模式且计时中：结束保存切换/重置不保存切换/取消
   - 倒计时归零：完成动画+文字，记录一次
   - 底部预留：背景设置、纯音乐（提示未开放）
   ============================================ */
const TimerPage = {
  async render(app) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const $ = sel => app.querySelector(sel);
    const R = 90, CIRC = 2 * Math.PI * R;

    // 计时状态（时间戳口径）
    let mode = 'countup';        // countup | countdown
    let state = 'idle';          // idle | running | paused | done
    let configuredMin = 25;      // 倒计时设定分钟
    let customMin = '';          // 自定义输入
    let accSec = 0;              // 暂停时冻结的累计秒
    let startTs = 0;             // 本次运行开始时间戳
    let tick = null;             // 渲染定时器
    let savedThisRun = false;    // 归零只记录一次

    function elapsedNow() {
      if (state !== 'running') return accSec;
      return accSec + (Date.now() - startTs) / 1000;
    }

    function totalSec() {
      return mode === 'countdown' ? configuredMin * 60 : Infinity;
    }

    function renderTime() {
      const el = elapsedNow();
      let text, remainRatio = 1;
      if (mode === 'countup') {
        text = fmtHMS(el);
      } else {
        const remain = Math.max(0, totalSec() - el);
        text = fmtMS(remain);
        remainRatio = totalSec() ? remain / totalSec() : 1;
        // 归零检测
        if (state === 'running' && remain <= 0) {
          finishByZero();
          return;
        }
      }
      $('#timer-text').textContent = text;
      $('#ring-fg').style.strokeDashoffset = CIRC * (1 - (mode === 'countdown' ? remainRatio : (el % 60) / 60));
      if (mode === 'countup') {
        // 正计时：圆环按秒循环
        $('#ring-fg').style.strokeDashoffset = CIRC * (1 - (1 - (el % 60) / 60));
      }
    }

    function startTick() {
      stopTick();
      tick = setInterval(renderTime, 250);
    }
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

    function setStateLabel() {
      const map = { idle: '待机', running: '计时中', paused: '已暂停', done: '计时完成！' };
      $('#timer-state').textContent = map[state];
    }

    function renderActions() {
      const box = $('#timer-actions');
      if (state === 'idle') {
        box.innerHTML = `<button class="btn btn-primary" id="a-start">开始</button>`;
        $('#a-start').addEventListener('click', doStart);
      } else if (state === 'running') {
        box.innerHTML = `
          <button class="btn btn-secondary" id="a-pause">暂停</button>
          <button class="btn btn-outline" id="a-end">结束</button>
          <button class="btn btn-outline" id="a-reset">重置</button>`;
        $('#a-pause').addEventListener('click', doPause);
        $('#a-end').addEventListener('click', doEnd);
        $('#a-reset').addEventListener('click', doReset);
      } else if (state === 'paused') {
        box.innerHTML = `
          <button class="btn btn-primary" id="a-resume">继续</button>
          <button class="btn btn-outline" id="a-end">结束</button>
          <button class="btn btn-outline" id="a-reset">重置</button>`;
        $('#a-resume').addEventListener('click', doResume);
        $('#a-end').addEventListener('click', doEnd);
        $('#a-reset').addEventListener('click', doReset);
      } else if (state === 'done') {
        box.innerHTML = `<button class="btn btn-primary" id="a-restart">重新开始</button>`;
        $('#a-restart').addEventListener('click', () => {
          // 完成后重新开始：新计时，不重复保存旧记录
          state = 'idle'; accSec = 0; savedThisRun = false;
          hideDone(); setStateLabel(); renderTime(); renderActions(); renderPresets();
        });
      }
      setStateLabel();
    }

    function doStart() {
      if (mode === 'countdown' && configuredMin <= 0) {
        showToast('请先选择时长'); return;
      }
      accSec = 0; savedThisRun = false;
      startTs = Date.now();
      state = 'running';
      startTick(); renderActions(); renderPresets();
    }
    function doPause() {
      accSec = elapsedNow();
      state = 'paused';
      stopTick(); renderActions(); renderTime();
    }
    function doResume() {
      startTs = Date.now();
      state = 'running';
      startTick(); renderActions();
    }
    async function doEnd() {
      const el = elapsedNow();
      stopTick();
      state = 'idle';
      // 结束保存本次实际计时时长
      if (el >= 1) {
        await store.createTimerRecord(user.id, {
          mode, configuredDuration: mode === 'countdown' ? configuredMin * 60 : 0,
          elapsedSeconds: Math.round(el),
          endedAt: new Date().toISOString(),
          result: 'ended'
        });
        showToast('计时已保存');
      }
      accSec = 0;
      renderActions(); renderTime(); renderPresets();
    }
    function doReset() {
      // 重置不保存
      stopTick();
      state = 'idle'; accSec = 0;
      renderActions(); renderTime(); renderPresets();
      showToast('已重置，不保存记录');
    }
    async function finishByZero() {
      // 倒计时归零：完成动画+文字，记录一次
      stopTick();
      accSec = totalSec();
      state = 'done';
      if (!savedThisRun) {
        savedThisRun = true;
        await store.createTimerRecord(user.id, {
          mode, configuredDuration: configuredMin * 60,
          elapsedSeconds: configuredMin * 60,
          endedAt: new Date().toISOString(),
          result: 'completed'
        });
      }
      $('#timer-text').textContent = '00:00';
      $('#ring-fg').style.strokeDashoffset = CIRC;
      showDone();
      renderActions(); renderPresets();
    }

    function showDone() {
      $('#timer-done').style.display = 'flex';
      $('#timer-done').innerHTML = `
        <div style="font-size:44px">🎉</div>
        <div class="timer-done-text">计时完成！</div>`;
    }
    function hideDone() { $('#timer-done').style.display = 'none'; }

    /* ---------- 模式切换（含确认弹窗） ---------- */
    function switchMode(newMode) {
      if (newMode === mode) return;
      if (state === 'running' || state === 'paused') {
        // 三选项：结束保存后切换 / 重置不保存后切换 / 取消
        const mask = document.createElement('div');
        mask.className = 'modal-center-mask';
        mask.innerHTML = `
          <div class="modal-center" role="alertdialog">
            <div class="modal-title">切换计时模式</div>
            <div class="modal-text">当前有进行中的计时，切换前请选择处理方式</div>
            <div class="modal-actions">
              <button class="btn btn-primary" id="sw-save">结束并保存后切换</button>
              <button class="btn btn-secondary" id="sw-reset">重置不保存后切换</button>
              <button class="btn btn-outline" id="sw-cancel">取消切换</button>
            </div>
          </div>`;
        document.body.appendChild(mask);
        mask.querySelector('#sw-save').addEventListener('click', async () => {
          const el = elapsedNow();
          if (el >= 1) {
            await store.createTimerRecord(user.id, {
              mode, configuredDuration: mode === 'countdown' ? configuredMin * 60 : 0,
              elapsedSeconds: Math.round(el),
              endedAt: new Date().toISOString(), result: 'ended'
            });
          }
          mask.remove();
          applySwitch(newMode);
          showToast('已保存并切换');
        });
        mask.querySelector('#sw-reset').addEventListener('click', () => {
          mask.remove();
          applySwitch(newMode);
          showToast('已重置并切换');
        });
        mask.querySelector('#sw-cancel').addEventListener('click', () => mask.remove());
        mask.addEventListener('click', e => { if (e.target === mask) mask.remove(); });
      } else {
        applySwitch(newMode);
      }
    }

    function applySwitch(newMode) {
      stopTick();
      mode = newMode;
      state = 'idle'; accSec = 0; savedThisRun = false;
      hideDone();
      renderTime(); renderActions(); renderPresets();
      app.querySelectorAll('.segment-btn[data-mode]').forEach(b =>
        b.classList.toggle('active', b.dataset.mode === mode));
    }

    /* ---------- 预设与自定义 ---------- */
    function renderPresets() {
      const box = $('#timer-presets');
      const editable = state === 'idle';
      if (mode === 'countdown') {
        box.style.display = 'flex';
        const presets = [15, 25, 30, 45, 60];
        box.innerHTML = presets.map(m =>
          `<button class="preset-chip ${m === configuredMin ? 'active' : ''}" data-min="${m}" ${editable ? '' : 'disabled'}>${m}分钟</button>`
        ).join('') + `
          <span class="cat-select-row" style="flex-wrap:nowrap">
            <input class="field-input" id="custom-min" type="number" min="1" placeholder="自定义"
              value="${customMin}" ${editable ? '' : 'disabled'}
              style="min-height:40px;width:96px;padding:0 10px">
            <button class="preset-chip" id="custom-ok" ${editable ? '' : 'disabled'}>确定</button>
          </span>`;
        box.querySelectorAll('.preset-chip[data-min]').forEach(b => {
          b.addEventListener('click', () => {
            configuredMin = Number(b.dataset.min);
            customMin = '';
            renderPresets(); renderTime();
          });
        });
        const okBtn = box.querySelector('#custom-ok');
        const input = box.querySelector('#custom-min');
        const applyCustom = () => {
          const v = Number(input.value);
          if (!v || v <= 0) { showToast('自定义时长须大于0'); return; }
          configuredMin = v; customMin = String(v);
          renderPresets(); renderTime();
        };
        okBtn.addEventListener('click', applyCustom);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') applyCustom(); });
      } else {
        box.style.display = 'none';
      }
    }

    /* ---------- 页面骨架 ---------- */
    app.innerHTML = `
      <div class="page timer-page">
        <div class="timer-top">
          <button class="btn-back" id="btn-back" aria-label="返回主页">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="timer-top-title">计时器</div>
          <div class="timer-top-date">${fmtDateCN(todayStr())}</div>
        </div>

        <div class="segment timer-segment" role="tablist" aria-label="计时模式">
          <button class="segment-btn active" data-mode="countup">正计时</button>
          <button class="segment-btn" data-mode="countdown">倒计时</button>
        </div>

        <div class="timer-ring-wrap">
          <svg class="timer-ring" width="220" height="220" viewBox="0 0 220 220">
            <circle class="timer-ring-bg" cx="110" cy="110" r="${R}" fill="none" stroke-width="10"/>
            <circle class="timer-ring-fg" id="ring-fg" cx="110" cy="110" r="${R}" fill="none"
              stroke-width="10" stroke-dasharray="${CIRC}" stroke-dashoffset="0"
              transform="rotate(-90 110 110)"/>
          </svg>
          <div class="timer-display">
            <div class="timer-time" id="timer-text">00:00:00</div>
            <div class="timer-state-label" id="timer-state">待机</div>
          </div>
          <div class="timer-done-overlay" id="timer-done" style="display:none"></div>
          <div class="timer-cat">${Cat.hourglass(76)}</div>
        </div>

        <div class="timer-presets" id="timer-presets"></div>

        <div class="timer-actions" id="timer-actions"></div>

        <div class="timer-reserved">
          <button class="reserved-entry" id="btn-bg-setting">🖼️ 背景设置</button>
          <button class="reserved-entry" id="btn-music">🎵 纯音乐</button>
        </div>
      </div>`;

    $('#btn-back').addEventListener('click', () => router.go('/home'));
    app.querySelectorAll('.segment-btn[data-mode]').forEach(b => {
      b.addEventListener('click', () => switchMode(b.dataset.mode));
    });
    // 暂缓入口：保留控件，提示未开放
    $('#btn-bg-setting').addEventListener('click', () => showToast('背景设置功能暂未开放'));
    $('#btn-music').addEventListener('click', () => showToast('纯音乐功能暂未开放'));

    renderTime(); renderActions(); renderPresets();

    return {
      destroy() { stopTick(); }
    };
  }
};
