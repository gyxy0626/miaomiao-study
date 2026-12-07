/* ============================================
   01 欢迎界面（确认稿）
   布局：猫爪品牌标识 + 布丁喵挥爪 + 名称 + 标语
   交互：登录→02，立即注册→03；无第三方登录
   ============================================ */
const WelcomePage = {
  async render(app) {
    app.innerHTML = `
      <div class="page welcome-page">
        <div class="welcome-brand">
          <div aria-label="喵喵督学品牌标识">${Cat.brandPaw(30)}</div>
          <div class="welcome-cat">${Cat.wave(170)}</div>
          <h1 class="welcome-title">喵喵督学</h1>
          <p class="welcome-slogan">每一点进步，都有喵陪伴</p>
        </div>
        <div class="welcome-actions">
          <button class="btn btn-primary" id="btn-go-login">登录</button>
          <button class="btn btn-secondary" id="btn-go-register">立即注册</button>
        </div>
        <div class="welcome-footer">
          ${Cat.brandPaw(16)} 喵喵督学平台
        </div>
      </div>`;
    app.querySelector('#btn-go-login').addEventListener('click', () => router.go('/login'));
    app.querySelector('#btn-go-register').addEventListener('click', () => router.go('/register'));
    return this;
  }
};
