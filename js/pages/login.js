/* ============================================
   02 登录界面（确认稿）
   布局：返回箭头 + 布丁喵用电脑 + 白表单卡（手机号/密码）
   交互：密码眼睛切换；记住我/忘记密码（预留）；
        登录成功→04；失败留页显示错误；返回→01；注册→03
   ============================================ */
const LoginPage = {
  async render(app) {
    app.innerHTML = `
      <div class="page auth-page">
        <div class="topbar">
          <button class="btn-back" id="btn-back" aria-label="返回">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="topbar-title">登录</div>
          <div style="width:44px"></div>
        </div>
        <div class="auth-cat">${Cat.computer(150)}</div>
        <div class="auth-card">
          <div class="field" id="f-phone">
            <label class="field-label" for="login-phone">手机号</label>
            <input class="field-input" id="login-phone" type="tel" maxlength="11"
              placeholder="请输入手机号" autocomplete="username" inputmode="numeric">
            <div class="field-error" id="e-phone"></div>
          </div>
          <div class="field" id="f-pwd">
            <label class="field-label" for="login-pwd">密码</label>
            <div class="field-input-wrap">
              <input class="field-input" id="login-pwd" type="password"
                placeholder="请输入密码" autocomplete="current-password">
              <button class="pwd-toggle" id="pwd-toggle" aria-label="切换密码可见性">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" id="eye-icon">
                  <path d="M2 12 C5 6.5 8.5 4.5 12 4.5 C15.5 4.5 19 6.5 22 12 C19 17.5 15.5 19.5 12 19.5 C8.5 19.5 5 17.5 2 12 Z" stroke="currentColor" stroke-width="2"/>
                  <circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="2"/>
                </svg>
              </button>
            </div>
            <div class="field-error" id="e-pwd"></div>
          </div>
          <div class="auth-links">
            <label class="check-row"><input type="checkbox" id="remember-me">记住我</label>
            <a href="javascript:void(0)" id="forgot-link">忘记密码？</a>
          </div>
        </div>
        <div style="margin-top:16px">
          <button class="btn btn-primary" id="btn-login">登录</button>
        </div>
        <div class="auth-bottom">还没有账号？<a href="#/register">立即注册</a></div>
        <div class="demo-tip">演示环境：非生产级认证，请勿使用真实密码</div>
        <div class="auth-footer">${Cat.brandPaw(14)} 喵喵督学平台</div>
      </div>`;

    const $ = sel => app.querySelector(sel);
    const phoneEl = $('#login-phone'), pwdEl = $('#login-pwd');

    $('#btn-back').addEventListener('click', () => router.go('/'));

    // 密码可见性切换
    $('#pwd-toggle').addEventListener('click', () => {
      const show = pwdEl.type === 'password';
      pwdEl.type = show ? 'text' : 'password';
      $('#eye-icon').style.opacity = show ? '1' : '0.45';
    });

    // 忘记密码：流程未确认，提示预留
    $('#forgot-link').addEventListener('click', () => showToast('找回密码功能暂未开放，敬请期待'));

    function setError(fieldId, errId, msg) {
      $(fieldId).classList.toggle('invalid', !!msg);
      $(errId).textContent = msg || '';
      $(errId).classList.toggle('show', !!msg);
    }

    async function doLogin() {
      const btn = $('#btn-login');
      // 清除旧错误
      setError('#f-phone', '#e-phone', '');
      setError('#f-pwd', '#e-pwd', '');
      const phone = phoneEl.value.trim();
      const pwd = pwdEl.value;
      if (!phone) { setError('#f-phone', '#e-phone', '请输入手机号'); phoneEl.focus(); return; }
      if (!isValidPhone(phone)) { setError('#f-phone', '#e-phone', '手机号格式不正确'); phoneEl.focus(); return; }
      if (!pwd) { setError('#f-pwd', '#e-pwd', '请输入密码'); pwdEl.focus(); return; }

      btn.disabled = true; btn.textContent = '登录中...';
      try {
        const res = await auth.login(phone, pwd);
        if (res.ok) {
          showToast('登录成功，喵~');
          router.go('/home');
        } else {
          // 失败留页显示原因
          if (res.msg.includes('手机号')) setError('#f-phone', '#e-phone', res.msg);
          else if (res.msg.includes('密码')) setError('#f-pwd', '#e-pwd', res.msg);
          else showToast(res.msg);
        }
      } catch (e) {
        showToast('登录失败，请稍后重试');
      } finally {
        btn.disabled = false; btn.textContent = '登录';
      }
    }

    $('#btn-login').addEventListener('click', doLogin);
    pwdEl.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
    phoneEl.addEventListener('keydown', e => { if (e.key === 'Enter') pwdEl.focus(); });

    return this;
  }
};
