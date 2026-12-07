/* ============================================
   03 注册界面（确认稿 + 邀请码注册）
   布局：返回 + 布丁喵翻书 + 表单
   字段：手机号、邀请码、密码、确认密码、昵称
   交互：校验必填/两次密码一致/密码6-20位/昵称2-12位；
        邀请码校验（飞书表格预存，使用后标记已用）；
        注册成功→02（演示建议返回登录）
   ============================================ */
const RegisterPage = {
  async render(app) {
    app.innerHTML = `
      <div class="page auth-page">
        <div class="topbar">
          <button class="btn-back" id="btn-back" aria-label="返回">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="topbar-title">注册</div>
          <div style="width:44px"></div>
        </div>
        <div class="auth-cat">${Cat.read(140)}</div>
        <div class="auth-card">
          <div class="field" id="f-phone">
            <label class="field-label" for="reg-phone">手机号</label>
            <input class="field-input" id="reg-phone" type="tel" maxlength="11"
              placeholder="请输入手机号" inputmode="numeric">
            <div class="field-error" id="e-phone"></div>
          </div>
          <div class="field" id="f-invite">
            <label class="field-label" for="reg-invite">邀请码</label>
            <input class="field-input" id="reg-invite" type="text"
              placeholder="请输入邀请码（如 MM001）" autocomplete="off" style="text-transform:uppercase">
            <div class="field-error" id="e-invite"></div>
          </div>
          <div class="field" id="f-pwd">
            <label class="field-label" for="reg-pwd">密码（6-20位）</label>
            <div class="field-input-wrap">
              <input class="field-input" id="reg-pwd" type="password" maxlength="20"
                placeholder="请设置密码" autocomplete="new-password">
              <button class="pwd-toggle" id="pwd-toggle" aria-label="切换密码可见性">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" id="eye-icon">
                  <path d="M2 12 C5 6.5 8.5 4.5 12 4.5 C15.5 4.5 19 6.5 22 12 C19 17.5 15.5 19.5 12 19.5 C8.5 19.5 5 17.5 2 12 Z" stroke="currentColor" stroke-width="2"/>
                  <circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="2"/>
                </svg>
              </button>
            </div>
            <div class="field-error" id="e-pwd"></div>
          </div>
          <div class="field" id="f-pwd2">
            <label class="field-label" for="reg-pwd2">确认密码</label>
            <input class="field-input" id="reg-pwd2" type="password" maxlength="20"
              placeholder="请再次输入密码" autocomplete="new-password">
            <div class="field-error" id="e-pwd2"></div>
          </div>
          <div class="field" id="f-nick">
            <label class="field-label" for="reg-nick">昵称（2-12个字符）</label>
            <input class="field-input" id="reg-nick" type="text" maxlength="12"
              placeholder="给自己起个可爱的名字吧">
            <div class="field-error" id="e-nick"></div>
          </div>
        </div>
        <div style="margin-top:16px">
          <button class="btn btn-primary" id="btn-register">立即注册</button>
        </div>
        <div class="auth-bottom">已有账号？<a href="#/login">立即登录</a></div>
        <div class="demo-tip">演示环境：邀请码注册制，非真实短信服务</div>
        <div class="auth-footer">${Cat.brandPaw(14)} 喵喵督学平台</div>
      </div>`;

    const $ = sel => app.querySelector(sel);
    const phoneEl = $('#reg-phone'), inviteEl = $('#reg-invite'),
          pwdEl = $('#reg-pwd'), pwd2El = $('#reg-pwd2'), nickEl = $('#reg-nick');

    $('#btn-back').addEventListener('click', () => router.go('/'));

    $('#pwd-toggle').addEventListener('click', () => {
      const show = pwdEl.type === 'password';
      pwdEl.type = show ? 'text' : 'password';
      $('#eye-icon').style.opacity = show ? '1' : '0.45';
    });

    function setError(fieldId, errId, msg) {
      $(fieldId).classList.toggle('invalid', !!msg);
      $(errId).textContent = msg || '';
      $(errId).classList.toggle('show', !!msg);
    }
    function clearErrors() {
      [['#f-phone', '#e-phone'], ['#f-invite', '#e-invite'], ['#f-pwd', '#e-pwd'],
       ['#f-pwd2', '#e-pwd2'], ['#f-nick', '#e-nick']]
        .forEach(([f, e]) => setError(f, e, ''));
    }

    async function doRegister() {
      clearErrors();
      const phone = phoneEl.value.trim();
      const invite = inviteEl.value.trim().toUpperCase();
      const pwd = pwdEl.value;
      const pwd2 = pwd2El.value;
      const nick = nickEl.value.trim();
      let bad = false;

      if (!phone) { setError('#f-phone', '#e-phone', '请输入手机号'); bad = true; }
      else if (!isValidPhone(phone)) { setError('#f-phone', '#e-phone', '手机号格式不正确'); bad = true; }
      if (!invite) { setError('#f-invite', '#e-invite', '请输入邀请码'); bad = true; }
      if (!pwd) { setError('#f-pwd', '#e-pwd', '请设置密码'); bad = true; }
      else if (pwd.length < 6 || pwd.length > 20) { setError('#f-pwd', '#e-pwd', '密码需为6-20位'); bad = true; }
      if (!pwd2) { setError('#f-pwd2', '#e-pwd2', '请再次输入密码'); bad = true; }
      else if (pwd && pwd2 !== pwd) { setError('#f-pwd2', '#e-pwd2', '两次输入的密码不一致'); bad = true; }
      if (!nick) { setError('#f-nick', '#e-nick', '请输入昵称'); bad = true; }
      else if (nick.length < 2 || nick.length > 12) { setError('#f-nick', '#e-nick', '昵称需为2-12个字符'); bad = true; }
      if (bad) return;

      const btn = $('#btn-register');
      btn.disabled = true; btn.textContent = '注册中...';
      try {
        const res = await auth.register({ phone, inviteCode: invite, password: pwd, nickname: nick });
        if (res.ok) {
          showToast('注册成功，请登录喵~');
          router.go('/login');
        } else {
          if (res.msg.includes('手机号')) setError('#f-phone', '#e-phone', res.msg);
          else if (res.msg.includes('邀请码')) setError('#f-invite', '#e-invite', res.msg);
          else if (res.msg.includes('密码')) setError('#f-pwd', '#e-pwd', res.msg);
          else if (res.msg.includes('昵称')) setError('#f-nick', '#e-nick', res.msg);
          else showToast(res.msg);
        }
      } catch (e) {
        showToast('注册失败，请稍后重试');
      } finally {
        btn.disabled = false; btn.textContent = '立即注册';
      }
    }

    $('#btn-register').addEventListener('click', doRegister);
    [phoneEl, inviteEl, pwdEl, pwd2El, nickEl].forEach(el =>
      el.addEventListener('keydown', e => { if (e.key === 'Enter') doRegister(); }));

    return this;
  }
};
