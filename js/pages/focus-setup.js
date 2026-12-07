/* ============================================
   11 专注模式设置（第二版确认稿）
   - 左上home + 标题 + 布丁喵学习场景
   - 三个预设单选：25+5 / 50+10 / 90+15（分钟）
   - 自定义：专注>0且≤1440分；休息>0且≤720分
   - 首次默认25+5，之后记住上次方案
   - 开始专注 → 12
   ============================================ */
const FocusSetupPage = {
  async render(app) {
    const user = await auth.requireLogin();
    if (!user) return this;

    const $ = sel => app.querySelector(sel);
    const PRESETS = [
      { label: '番茄专注', focus: 25, rest: 5 },
      { label: '标准专注', focus: 50, rest: 10 },
      { label: '深度专注', focus: 90, rest: 15 }
    ];

    // 读取上次方案（记忆）
    const prefs = await store.getPreferences(user.id);
    let scheme = prefs.lastFocusScheme || { focus: 25, rest: 5, isPreset: 0 };
    let selPreset = -1;
    PRESETS.forEach((p, i) => {
      if (p.focus === scheme.focus && p.rest === scheme.rest) selPreset = i;
    });

    function renderPresetState() {
      app.querySelectorAll('.radio-card[data-preset]').forEach(el => {
        el.classList.toggle('active', Number(el.dataset.preset) === selPreset);
      });
    }

    app.innerHTML = `
      <div class="page">
        <div class="focus-setup-head">
          <button class="btn-back" id="btn-home" aria-label="返回主页">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 11 L12 4 L21 11 M5 10 V20 H19 V10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="topbar-title">专注模式</div>
          <div style="width:44px"></div>
        </div>

        <div class="auth-cat">${Cat.study(130)}</div>

        <div class="preset-label">常用方案</div>
        <div class="focus-presets">
          ${PRESETS.map((p, i) => `
            <button class="radio-card" data-preset="${i}">
              <span class="radio-dot"></span>
              <span style="flex:1;text-align:left">
                <div style="font-weight:700">${p.label}</div>
                <div class="text-aux">专注 ${p.focus} 分钟 · 休息 ${p.rest} 分钟</div>
              </span>
              <span class="preset-values"><strong>${p.focus}</strong>+${p.rest}</span>
            </button>`).join('')}
        </div>

        <div class="preset-label" style="margin-top:8px">自定义方案</div>
        <div class="focus-custom">
          <div>
            <label class="custom-field-label" for="cf-focus">专注时长（分钟）</label>
            <div class="custom-input-row">
              <input class="field-input" id="cf-focus" type="number" min="1" max="1440"
                value="${selPreset < 0 ? scheme.focus : ''}" placeholder="如 30">
              <span class="custom-unit">分钟</span>
            </div>
          </div>
          <div>
            <label class="custom-field-label" for="cf-rest">休息时长（分钟）</label>
            <div class="custom-input-row">
              <input class="field-input" id="cf-rest" type="number" min="1" max="720"
                value="${selPreset < 0 ? scheme.rest : ''}" placeholder="如 5">
              <span class="custom-unit">分钟</span>
            </div>
          </div>
        </div>
        <div class="custom-error" id="custom-err"></div>

        <div class="focus-tip">
          <span>💡</span>
          <span>专注与休息将自动循环，直到你主动结束。专注过程中不可暂停。</span>
        </div>

        <div style="margin-top:12px">
          <button class="btn btn-primary" id="btn-start">开始专注</button>
        </div>
      </div>`;

    $('#btn-home').addEventListener('click', () => router.go('/home'));

    app.querySelectorAll('.radio-card[data-preset]').forEach(el => {
      el.addEventListener('click', () => {
        selPreset = Number(el.dataset.preset);
        const p = PRESETS[selPreset];
        scheme = { focus: p.focus, rest: p.rest };
        $('#cf-focus').value = '';
        $('#cf-rest').value = '';
        $('#custom-err').classList.remove('show');
        renderPresetState();
      });
    });

    // 输入自定义时取消预设高亮
    $('#cf-focus').addEventListener('input', () => { selPreset = -1; renderPresetState(); });
    $('#cf-rest').addEventListener('input', () => { selPreset = -1; renderPresetState(); });

    $('#btn-start').addEventListener('click', async () => {
      const errEl = $('#custom-err');
      errEl.classList.remove('show');
      let f = Number($('#cf-focus').value);
      let r = Number($('#cf-rest').value);
      if (selPreset >= 0) {
        f = PRESETS[selPreset].focus;
        r = PRESETS[selPreset].rest;
      }
      // 校验：专注>0且≤24h(1440分)；休息>0且≤12h(720分)
      if (!f || f <= 0 || f > 1440) {
        errEl.textContent = '专注时长须大于0且不超过1440分钟（24小时）';
        errEl.classList.add('show'); return;
      }
      if (!r || r <= 0 || r > 720) {
        errEl.textContent = '休息时长须大于0且不超过720分钟（12小时）';
        errEl.classList.add('show'); return;
      }
      // 记住上次方案
      await store.setPreferences(user.id, {
        ...prefs, lastFocusScheme: { focus: f, rest: r }
      });
      // 写入运行状态（12页读取；时间戳口径）
      localStorage.setItem('miaomiao_focus_run', JSON.stringify({
        userId: user.id,
        focusSec: f * 60,
        restSec: r * 60,
        startedAt: Date.now()
      }));
      router.go('/focus/run');
    });

    renderPresetState();
    return this;
  }
};
